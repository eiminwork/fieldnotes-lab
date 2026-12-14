-- ============================================
-- ORACLE ENGINE — CHARACTER ANCHOR STORAGE
-- ============================================
-- Supports the character visual identity persistence contract:
--   - A character's portrait anchor is generated once (Flux or SVG)
--     and stored in `characters.anchor_embedding_id` as a public
--     Supabase Storage URL (or SVG data URL when Flux is unavailable).
--   - The anchor is reused for Flux character-consistency (Kontext)
--     on every Tier-2/Tier-3 panel for that character.
--
-- Per plan discovery: `anchor_embedding_id VARCHAR(255)` already exists
-- (001_initial.sql:51) and is reused as the anchor URL store. No new
-- column is needed. This migration only widens it for safety and
-- provisions the storage bucket.
-- Run AFTER 007_panel_storage.sql
-- ============================================

-- ============================================
-- 1. WIDEN anchor_embedding_id (255 -> 500)
--    A Supabase Storage public URL is well under 255 chars, but
--    SVG data URLs (the Tier-1 fallback anchor) can be large. While
--    those are stored as the full data URL only transiently (the SVG
--    composer regenerates deterministically on demand), widening avoids
--    silent truncation if a long anchor is ever persisted.
-- ============================================
ALTER TABLE characters ALTER COLUMN anchor_embedding_id TYPE VARCHAR(500);

-- ============================================
-- 2. CREATE STORAGE BUCKET: character-anchors
--    Public read (so <img src> can load it client-side without a
--    signed URL), writes restricted to the service role.
--
--    If running via the SQL editor without the storage schema,
--    create this bucket from the Supabase dashboard instead:
--      Storage -> New bucket -> name: character-anchors -> Public: ON
-- ============================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('character-anchors', 'character-anchors', true)
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- 3. STORAGE POLICIES for character-anchors
--    - Public SELECT (read) — anyone can view anchors
--    - No public INSERT/UPDATE/DELETE — only the service role
--      (server-side, bypasses RLS) uploads anchors at character creation
-- ============================================
CREATE POLICY "character-anchors public read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'character-anchors');

-- Note: writes are performed server-side with the service role key,
-- which bypasses RLS. No INSERT/UPDATE/DELETE policies are granted
-- to the anon/authenticated roles, so client uploads are blocked.

-- ============================================
-- 4. panels.storage_path INDEX (from migration 007)
--    Re-declared here defensively in case 007 was partially applied.
-- ============================================
CREATE INDEX IF NOT EXISTS idx_panels_storage_path ON panels(storage_path);
