-- Brand photography for dishes whose photo has been verified against the menu row.
-- Source of truth: scripts/photo-catalog.json (`menu_ready: true`), graded by
-- scripts/style-photos.mjs into public/images/food/.
--
-- Only attach a photo when it is unmistakably that dish: a wrong picture is worse
-- than no picture (see 0006_fix_menu_photos.sql). Frames that are prep shots, an
-- unconfirmed protein, or a dish that is not on the menu stay in the library and
-- out of the menu.
UPDATE menu_items SET image = '/images/food/sallate-panxhar-portokall-feta.jpg'
 WHERE id = 'sa4'; -- Sallatë Panxhar: panxhar, rukolë, djathë, portokall, arra

UPDATE menu_items SET image = '/images/food/pancakes-boronica-luleshtrydhe.jpg'
 WHERE id = 'm2'; -- Pancakes: fruta pylli (boronica, luleshtrydhe) dhe krem
