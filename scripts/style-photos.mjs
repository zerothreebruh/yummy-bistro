/**
 * Yummy Bistro — brand photo grade
 * ---------------------------------------------------------------------------
 * Applies the @yummy_bistro_tirana photographic style to raw dish photography:
 *
 *   - warm directional natural light (top-left key, bordeaux-weighted falloff)
 *   - clean ceramic on dark slate / neutral stone (keeps the set readable as one)
 *   - crisp, appetising texture (local contrast + restrained unsharp mask)
 *   - palette discipline: Bordeaux #6B2737, Warm Cream #F6F1E7,
 *     Mediterranean Olive #3D4F3D
 *
 * Input : public/images/            (raw phone photography, untouched)
 * Output: public/images/food/       (graded, web-ready, sRGB)
 *
 * Run: npm run photos
 *      node scripts/style-photos.mjs [--only=slug,slug] [--dry]
 *
 * The grade is deliberately conservative: it corrects the cool phone cast and
 * unifies colour temperature, it does not re-stage the food. A wrong picture is
 * worse than no picture (see migrations/0006_fix_menu_photos.sql).
 */
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = path.join(ROOT, 'public', 'images');
const OUT_DIR = path.join(ROOT, 'public', 'images', 'food');
const CATALOG = path.join(ROOT, 'scripts', 'photo-catalog.json');

/** Brand tokens — the only place colour is written down in this pipeline. */
export const BRAND = {
  bordeaux: '#6B2737',
  bordeauxDark: '#521C29',
  cream: '#F6F1E7',
  creamDark: '#EDE5D5',
  olive: '#3D4F3D',
  slate: '#2C2623',
};

/** Output targets. `long` = menu cards, `square` = 1:1 carousels. */
const TARGETS = [
  { key: 'long', width: 1280, height: 1280, fit: 'inside' },
  { key: 'square', width: 1080, height: 1080, fit: 'cover', prefix: '-1x1' },
];

/**
 * Channel mixer: neutralises the cool blue-grey cast of phone photography while
 * pulling slightly more red through the highlights. Coefficients stay near 1 so
 * nothing clips; the real work is the 0.945 blue gain.
 */
const RECOMB = [
  [1.045, 0.008, -0.006],
  [0.004, 1.005, 0.0],
  [0.0, 0.008, 0.945],
];

/** Warm cream veil, laid over everything so the set shares one light source. */
function warmVeil(w, h) {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
       <rect width="100%" height="100%" fill="${BRAND.cream}" fill-opacity="0.16"/>
     </svg>`,
  );
}

/** Directional key light: cream highlight top-left -> bordeaux falloff bottom-right. */
function directionalLight(w, h) {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
       <defs>
         <linearGradient id="d" x1="0" y1="0" x2="1" y2="1">
           <stop offset="0%"   stop-color="${BRAND.cream}"    stop-opacity="0.34"/>
           <stop offset="45%"  stop-color="${BRAND.cream}"    stop-opacity="0.06"/>
           <stop offset="72%"  stop-color="${BRAND.bordeaux}" stop-opacity="0.10"/>
           <stop offset="100%" stop-color="${BRAND.bordeauxDark}" stop-opacity="0.26"/>
         </linearGradient>
       </defs>
       <rect width="100%" height="100%" fill="url(#d)"/>
     </svg>`,
  );
}

/** Slate vignette — reads as "dark slate table" and centres the ceramic. */
function slateVignette(w, h) {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
       <defs>
         <radialGradient id="v" cx="50%" cy="46%" r="72%">
           <stop offset="55%" stop-color="${BRAND.slate}" stop-opacity="0"/>
           <stop offset="100%" stop-color="${BRAND.slate}" stop-opacity="0.42"/>
         </radialGradient>
       </defs>
       <rect width="100%" height="100%" fill="url(#v)"/>
     </svg>`,
  );
}

/**
 * One image through the brand grade.
 * Order matters: cast -> tone -> local contrast -> light -> texture.
 */
async function grade(input, { width, height, fit }) {
  const base = sharp(input, { failOn: 'none' }).rotate();

  const resized = fit === 'cover'
    ? base.resize(width, height, { fit: 'cover', position: sharp.strategy.attention })
    : base.resize(width, height, { fit: 'inside', withoutEnlargement: true });

  const piped = await resized
    .toColourspace('srgb')
    .recomb(RECOMB)                       // kill the cool cast, warm the reds
    .linear(1.06, -7)                     // gentle contrast, slightly deeper blacks
    .clahe({ width: 48, height: 48, maxSlope: 2 }) // crisp texture, flat-proof
    .sharpen({ sigma: 0.9, m1: 0.4, m2: 1.8 })
    .toBuffer({ resolveWithObject: true });

  const { width: w, height: h } = piped.info;
  return sharp(piped.data)
    .composite([
      { input: warmVeil(w, h), blend: 'soft-light' },
      { input: directionalLight(w, h), blend: 'soft-light' },
      { input: slateVignette(w, h), blend: 'multiply' },
    ])
    .jpeg({ quality: 84, mozjpeg: true, chromaSubsampling: '4:4:4', progressive: true })
    .toBuffer({ resolveWithObject: true });
}

function slugify(name) {
  return name
    .replace(/\.(jpe?g|png)$/i, '')
    .replace(/^WhatsApp Image 2026-12-04 at /, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function loadCatalog() {
  if (!existsSync(CATALOG)) return {};
  const rows = JSON.parse(await readFile(CATALOG, 'utf8'));
  return Object.fromEntries(rows.map((r) => [r.file, r]));
}

async function main() {
  const args = process.argv.slice(2);
  const only = (args.find((a) => a.startsWith('--only=')) || '').slice(7);
  const dry = args.includes('--dry');
  const filter = only ? new Set(only.split(',').map((s) => s.trim())) : null;

  await mkdir(OUT_DIR, { recursive: true });
  const catalog = await loadCatalog();

  const files = (await readdir(SRC_DIR))
    .filter((f) => /\.(jpe?g|png)$/i.test(f))
    .sort();

  const manifest = [];
  for (const file of files) {
    const meta = catalog[file] || {};
    const slug = meta.slug || slugify(file);
    if (meta.duplicate_of) {
      console.log(`  ${file} -> skipped (byte-identical to ${meta.duplicate_of})`);
      continue;
    }
    if (filter && !filter.has(slug) && !filter.has(file)) continue;

    const src = path.join(SRC_DIR, file);
    for (const target of TARGETS) {
      const outName = `${slug}${target.prefix || ''}.jpg`;
      const outPath = path.join(OUT_DIR, outName);
      if (dry) {
        console.log(`[dry] ${file} -> images/food/${outName}`);
        continue;
      }
      const { data, info } = await grade(src, target);
      await writeFile(outPath, data);
      console.log(
        `  ${file} -> images/food/${outName}  ${info.width}x${info.height}  ${Math.round(data.length / 1024)}KB`,
      );
      if (target.key === 'long') {
        manifest.push({
          slug,
          file: `images/food/${outName}`,
          square: `images/food/${slug}-1x1.jpg`,
          source: file,
          dish_sq: meta.dish_sq || null,
          dish_en: meta.dish_en || null,
          category: meta.category || null,
          // A photo is only safe to attach to a menu item once someone has
          // confirmed it shows that dish. `confidence` comes from the catalog
          // pass; low-confidence frames stay in the library but not on the menu.
          confidence: meta.confidence || null,
          menu_ready: meta.confidence === 'high',
          style_gaps: meta.style_notes || null,
          alt_sq: meta.alt_sq || (meta.dish_sq ? `${meta.dish_sq} në Yummy Bistro, Tiranë` : ''),
          alt_en: meta.alt_en || (meta.dish_en ? `${meta.dish_en} at Yummy Bistro, Tirana` : ''),
          width: info.width,
          height: info.height,
          bytes: data.length,
        });
      }
    }
  }

  if (!dry) {
    await writeFile(
      path.join(OUT_DIR, 'manifest.json'),
      JSON.stringify(manifest, null, 2) + '\n',
      'utf8',
    );
    console.log(`\n${manifest.length} photos graded -> public/images/food/ (+ manifest.json)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
