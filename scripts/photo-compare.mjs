/**
 * Yummy Bistro — before/after review sheet
 * ---------------------------------------------------------------------------
 * Renders docs/photo-style-compare.jpg: raw phone photo on the left, graded
 * brand photo on the right, for a sample of the set. Use it to sign off a re-grade
 * without opening twenty files.
 *
 * Run: npm run photos:compare
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FOOD = path.join(ROOT, 'public', 'images', 'food');
const SRC = path.join(ROOT, 'public', 'images');
const OUT = path.join(ROOT, 'docs', 'photo-style-compare.jpg');

const CREAM = '#F6F1E7';
const BORDEAUX = '#6B2737';

const CELL = 300;      // image cell edge
const GUTTER = 12;     // space between cells
const LABEL = 26;      // label strip height per row
const PER_ROW = 2;     // pairs per row

function esc(s) {
  return String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
}

function label(text, x, y, w) {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${LABEL}">
       <rect width="100%" height="100%" fill="${CREAM}"/>
       <text x="4" y="17" font-family="DejaVu Sans, sans-serif" font-size="11"
             font-weight="700" fill="${BORDEAUX}">${esc(text)}</text>
     </svg>`,
  );
}

async function cell(src, { x, y }) {
  const buf = await sharp(src, { failOn: 'none' })
    .rotate()
    .resize(CELL, CELL, { fit: 'cover', position: 'centre' })
    .jpeg({ quality: 90 })
    .toBuffer();
  return { input: buf, left: x, top: y };
}

async function main() {
  const manifest = JSON.parse(await readFile(path.join(FOOD, 'manifest.json'), 'utf8'));

  // Review the photos a menu could actually use first, one per category.
  const seen = new Set();
  const picks = [];
  for (const row of manifest) {
    const key = row.category || 'x';
    if (seen.has(key)) continue;
    seen.add(key);
    picks.push(row);
    if (picks.length >= PER_ROW * 2) break;
  }
  while (picks.length < Math.min(PER_ROW * 2, manifest.length)) {
    const next = manifest.find((r) => !picks.includes(r));
    if (!next) break;
    picks.push(next);
  }

  const rows = Math.ceil(picks.length / PER_ROW);
  const colW = CELL * 2 + GUTTER * 3;
  const width = colW * PER_ROW + GUTTER;
  const rowH = CELL + LABEL + GUTTER;
  const height = rows * rowH + GUTTER;

  const composites = [];
  for (let i = 0; i < picks.length; i += 1) {
    const row = picks[i];
    const r = Math.floor(i / PER_ROW);
    const c = i % PER_ROW;
    const x0 = GUTTER + c * (colW + GUTTER);
    const y0 = GUTTER + r * rowH;

    composites.push(await cell(path.join(SRC, row.source), { x: x0, y: y0 + LABEL }));
    composites.push(await cell(path.join(FOOD, path.basename(row.file)), { x: x0 + CELL + GUTTER, y: y0 + LABEL }));
    composites.push({ input: label(`BEFORE — ${row.slug}`, x0, y0, CELL), left: x0, top: y0 });
    composites.push({
      input: label(`AFTER — brand grade`, x0 + CELL + GUTTER, y0, CELL),
      left: x0 + CELL + GUTTER,
      top: y0,
    });
  }

  const out = await sharp({
    create: { width, height, channels: 3, background: CREAM },
  })
    .composite(composites)
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();

  await writeFile(OUT, out);
  console.log(`wrote docs/photo-style-compare.jpg (${width}x${height}, ${Math.round(out.length / 1024)}KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
