-- ============================================
-- FIX: panel image_url was VARCHAR(500) which is too small for base64 SVG data URIs (~2000-3000 chars)
-- ============================================
ALTER TABLE panels ALTER COLUMN image_url TYPE TEXT;
ALTER TABLE panels ALTER COLUMN thumbnail_url TYPE TEXT;

-- ============================================
-- FIX: ensure cells.image_url can also hold data URIs if needed
-- ============================================
ALTER TABLE cells ALTER COLUMN map_tile_url TYPE TEXT;

-- ============================================
-- FIX: all items vignette / examine images
-- ============================================
ALTER TABLE items ALTER COLUMN vignette_url TYPE TEXT;
ALTER TABLE items ALTER COLUMN examine_image_url TYPE TEXT;

-- ============================================
-- FIX: graves image
-- ============================================
ALTER TABLE graves ALTER COLUMN image_url TYPE TEXT;