# Yummy Bistro — Photography & Image Style

> **@yummy_bistro_tirana** · warm directional natural light · clean ceramic on dark
> slate or neutral stone · crisp appetising texture · Bordeaux / Warm Cream / Olive

This is the single source of truth for how food and interior photography looks at
Yummy Bistro — on the website, on Instagram, on the 1920×1080 LED menu slides, and
in print. The executable half of this document is
[`scripts/style-photos.mjs`](../scripts/style-photos.mjs); this page explains the
*why* so a photographer, an editor, or an image model can reproduce it.

---

## 1. Palette

| Token | Hex | Role in photography |
| --- | --- | --- |
| Bordeaux | `#6B2737` | Shadow weight, wine/sauce/beet anchors, falloff at frame edges |
| Warm Cream | `#F6F1E7` | Ceramic, linen, highlight veil — the light itself |
| Mediterranean Olive | `#3D4F3D` | Herbs, foliage, olive oil — the freshness note |
| Slate (support) | `#2C2623` | Table surface, vignette floor |

Every frame should be readable with **only these three colours** plus food colour.
If a shot needs a fourth saturated colour to work, it is the wrong shot.

---

## 2. Light

- **Direction:** one soft key from **upper left, roughly 45°**, as if from a window.
  Shadows fall to the lower right and stay open, never crushed.
- **Quality:** diffuse, warm, natural. Late-morning or late-afternoon window light.
- **Falloff:** gentle — the frame edges go a half-stop darker (this becomes the
  bordeaux/slate vignette), so the eye lands on the ceramic.
- **Never:** on-camera flash, cool overhead ceiling light, mixed colour temperature,
  hard specular highlights on the plate rim.
- **Highlight handling:** the cream ceramic may clip slightly — that is the "warm
  cream" glow — but sauce and protein highlights must keep texture.

Directional light is what separates the brand from a phone snapshot. In the grade
this is reproduced by a cream→bordeaux linear overlay at 135° plus a slate vignette.

---

## 3. Set & props

- **Surface:** dark slate or neutral stone. Matte, never glossy black plexiglass.
  Wood is allowed only if it is dark and quiet.
- **Tableware:** clean ceramic — off-white / warm cream, matte or eggshell glaze,
  speckle welcome. Round plates for composed dishes, long platters for risotto and
  shared plates, shallow bowls for soup and pasta.
- **Cutlery:** brass or matte steel. No plastic, no chipped enamel, no branded china.
- **Props:** at most **one** supporting element — a linen napkin in cream, an olive
  sprig, a glass of red. Props support the dish; they never compete.
- **Background:** out of focus, uncluttered, warm-neutral. No visible hands, phones,
  receipts, staff, or other tables mid-service.

---

## 4. Food

- **Crisp appetising texture** is the point: blister on pizza crust, sear on the
  smash burger, gloss on a saffron cream, individual grains of Arborio, fresh-cut
  herb on top. Local contrast is raised in the grade (`clahe`) to protect this.
- **Plating:** centred, generous but not overflowing; wipe the rim. Garnish is
  deliberate — one herb cluster, not confetti.
- **Angle:** 3/4 overhead (~60°) for plates; full overhead for flat items (pizza,
  sandwiches, carousels); eye-level only for burgers and stacked plates.
- **Freshness cues:** a cut, a pull, a spoon resting in the sauce. Avoid staged
  steam and dry garnish.
- **Honesty rule:** the photo must show the dish as it is served, at the price on
  the menu. A wrong picture is worse than no picture — unphotographed dishes use the
  letterform monogram instead (see `migrations/0006_fix_menu_photos.sql`).

---

## 5. The grade

Raw dish photos are normalised to the brand look by `npm run photos`. The pipeline
is: **cast → tone → local contrast → light → texture**.

| Step | Operation | Why |
| --- | --- | --- |
| Cast | channel mixer `recomb`, blue gain `0.945`, red `1.045` | removes the cool blue-grey cast of phone photography |
| Tone | `linear(1.06, -7)` | gentle contrast, slightly deeper blacks so cream reads as cream |
| Local contrast | `clahe(48×48, maxSlope 2)` | crisp texture on crust, sear, rice, sauce |
| Light | cream veil `soft-light` 16% | one shared light source across the whole set |
| Direction | cream→bordeaux linear gradient, 135°, `soft-light` | the upper-left window key and its falloff |
| Vignette | radial slate `multiply`, 42% at corners | centres the ceramic, suggests the slate table |
| Texture | unsharp mask `sigma 0.9` | appetising bite without halos |

**Output contract**

- `public/images/food/<slug>.jpg` — 1280 px long edge (menu cards, LED slides)
- `public/images/food/<slug>-1x1.jpg` — 1080 × 1080 (Instagram carousels)
- sRGB, mozjpeg q84, 4:4:4, progressive
- `public/images/food/manifest.json` — dish names, category, dimensions, and
  **bilingual alt text** (`alt_sq` / `alt_en`)
- Raw originals stay untouched in `public/images/`

Dynamically uploaded menu photos (R2, served at `/images/menu/:key`) cannot be
graded server-side, so the site applies the `.photo-brand` CSS filter to them to
keep the set visually coherent. Re-run the script after any new photo shoot.

---

## 6. Do / Don't

| Do | Don't |
| --- | --- |
| One soft warm key, upper left | Flash, cool ceiling light, mixed sources |
| Matte cream ceramic on dark slate | Glossy plates, patterned china, plastic |
| Show real texture and a real portion | Over-style, over-garnish, hide the portion |
| Leave negative space top-right for the YB monogram | Fill the frame edge to edge with props |
| Grade for one light across the whole set | Auto-white-balance each photo separately |
| Alt text naming the dish in sq + en | `alt="image"` or `alt=""` on dish photos |

---

## 7. Reusable prompt (shoot brief or image model)

Paste this when briefing a photographer or generating imagery. It restates the
tokens literally so it travels between tools.

```text
Food photography for Yummy Bistro, a family-owned European bistro in Tirana.
Warm directional natural window light from the upper left, soft and diffuse, with
gentle falloff to the lower-right edge. Clean matte cream ceramic tableware with a
fine speckle glaze, set on a dark slate or neutral stone surface. Dark quiet
background, thrown out of focus. Crisp appetising texture: visible crust, sear,
gloss, individual rice grains, fresh-cut herbs. Restrained styling — one prop
maximum (cream linen, olive sprig, glass of red). Palette limited to Bordeaux
#6B2737, Warm Cream #F6F1E7 and Mediterranean Olive #3D4F3D plus natural food
colour. Business-casual, editorial, generous but honest portion. Negative space
upper right for a monogram. Shot on 50mm at f/2.8, 3/4 overhead for plates.

Avoid: on-camera flash, cool overhead light, blue or green colour cast, glossy
plates, plastic cutlery, cluttered background, visible hands or phones, staged
steam, oversaturated colour, stock-photo gloss, AI plastic sheen.
```

---

## 8. Alt text

Alt text is a menu item, not a caption. Rules:

1. Name the dish first, in the language of the page (`alt_sq` / `alt_en`).
2. Then the one thing the photo actually adds — plating, ceramic, garnish.
3. Twelve words maximum. No "image of", no price, no marketing adjectives.
4. Decorative frames (texture, background wash) keep `alt=""`.

Example — `Risotto me Kungull, Karkaleca & Domate të Thatë`:
`alt_sq`: "Rizoto kremoze me karkaleca në pjatë qeramike krem"
`alt_en`: "Creamy shrimp risotto in a cream ceramic platter"
