-- Photos that misrepresent the dish or duplicate another dish's image.
-- The petulla row carried a pizza photo; the breakfast sandwich shared its
-- image with the avocado toast. An honest monogram beats a wrong picture.
UPDATE menu_items SET image = NULL WHERE id IN ('m1', 'm3');
