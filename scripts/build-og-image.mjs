/**
 * Yummy Bistro — social / OG card in the brand photo style
 * ---------------------------------------------------------------------------
 * The old og-image.jpg was a screenshot of the homepage header. This builds a
 * proper 1200x630 card instead: a graded dish photo carrying the brand palette
 * (beetroot salad = Bordeaux) behind a bordeaux veil, with the YB monogram cut
 * out in Warm Cream and the address/phone line as the call to action.
 *
 * Run: npm run photos:og
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FOOD = path.join(ROOT, 'public', 'images', 'food');
const OUT = path.join(ROOT, 'public', 'og-image.jpg');

const W = 1200;
const H = 630;

const BORDEAUX = '#6B2737';
const CREAM = '#F6F1E7';
const OLIVE = '#3D4F3D';

// Beetroot salad: the one photo that already carries the Bordeaux/olive palette.
const HERO = process.env.OG_HERO || 'pancakes-boronica-luleshtrydhe.jpg';

function overlay() {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <linearGradient id="veil" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%"   stop-color="${BORDEAUX}" stop-opacity="0.96"/>
        <stop offset="38%"  stop-color="${BORDEAUX}" stop-opacity="0.90"/>
        <stop offset="66%"  stop-color="${BORDEAUX}" stop-opacity="0.52"/>
        <stop offset="100%" stop-color="${BORDEAUX}" stop-opacity="0.14"/>
      </linearGradient>
      <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%"   stop-color="#2C2623" stop-opacity="0"/>
        <stop offset="100%" stop-color="#2C2623" stop-opacity="0.34"/>
      </linearGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#veil)"/>
    <rect width="100%" height="100%" fill="url(#floor)"/>

    <!-- monogram -->
    <rect x="72" y="74" width="76" height="76" rx="18" fill="${CREAM}"/>
    <text x="110" y="126" text-anchor="middle" font-family="Georgia, 'DejaVu Serif', serif"
          font-size="38" font-weight="700" fill="${BORDEAUX}" letter-spacing="-1">YB</text>

    <!-- wordmark -->
    <text x="172" y="112" font-family="Georgia, 'DejaVu Serif', serif" font-size="34"
          font-weight="700" fill="${CREAM}" letter-spacing="1">YUMMY</text>
    <text x="174" y="140" font-family="Georgia, 'DejaVu Serif', serif" font-size="17"
          fill="${CREAM}" fill-opacity="0.82" letter-spacing="5.5">BISTRO</text>

    <!-- headline -->
    <text x="72" y="292" font-family="Georgia, 'DejaVu Serif', serif" font-size="62"
          font-weight="700" fill="${CREAM}" letter-spacing="-0.5">Kuzhinë evropiane</text>
    <text x="72" y="366" font-family="Georgia, 'DejaVu Serif', serif" font-size="62"
          font-weight="700" fill="${CREAM}" letter-spacing="-0.5">në zemër të Tiranës</text>

    <!-- rule -->
    <rect x="74" y="404" width="96" height="3" fill="#B88B4A"/>

    <!-- supporting line -->
    <text x="72" y="452" font-family="'DejaVu Sans', 'Segoe UI', sans-serif" font-size="22"
          fill="${CREAM}" fill-opacity="0.9">Mëngjes · Drekë biznesi · Darkë &amp; koktejle</text>

    <!-- footer line -->
    <text x="72" y="546" font-family="'DejaVu Sans', 'Segoe UI', sans-serif" font-size="20"
          font-weight="700" fill="${CREAM}" letter-spacing="0.4">Rruga Muhamet Gjallosha · Tiranë · +355 68 488 8093</text>
    <text x="72" y="578" font-family="'DejaVu Sans', 'Segoe UI', sans-serif" font-size="17"
          fill="${CREAM}" fill-opacity="0.72" letter-spacing="1.6">HAPUR ÇDO DITË 08:00 – 22:30 · YUMMYBISTROTIRANE.COM</text>

    <!-- olive sprig accent, the freshness note -->
    <g opacity="0.85" transform="translate(1092,78)">
      <path d="M0 60 C 10 34, 26 14, 48 0" stroke="${OLIVE}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <ellipse cx="16" cy="40" rx="9" ry="4.5" fill="${OLIVE}" transform="rotate(-38 16 40)"/>
      <ellipse cx="30" cy="22" rx="9" ry="4.5" fill="${OLIVE}" transform="rotate(-42 30 22)"/>
      <ellipse cx="25" cy="52" rx="8" ry="4" fill="${OLIVE}" transform="rotate(-18 25 52)"/>
      <ellipse cx="41" cy="34" rx="8" ry="4" fill="${OLIVE}" transform="rotate(-22 41 34)"/>
    </g>
  </svg>`);
}

async function main() {
  const hero = path.join(FOOD, HERO);
  // Crop in slightly (OG_ZOOM) so the ceramic — not the table clutter — fills the
  // right-hand third where the veil lifts.
  const zoom = Number(process.env.OG_ZOOM || 1.18);
  const base = await sharp(hero)
    .resize(Math.round(W * zoom), Math.round(H * zoom), { fit: 'cover', position: sharp.strategy.attention })
    .extract({ left: Math.round((W * zoom - W) / 2), top: Math.round((H * zoom - H) / 2), width: W, height: H })
    .modulate({ brightness: 1.02, saturation: 1.04 })
    .toBuffer();

  const out = await sharp(base)
    .composite([{ input: overlay(), blend: 'over' }])
    .jpeg({ quality: 88, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toBuffer();

  await writeFile(OUT, out);
  console.log(`wrote public/og-image.jpg (${W}x${H}, ${Math.round(out.length / 1024)}KB) from ${HERO}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
