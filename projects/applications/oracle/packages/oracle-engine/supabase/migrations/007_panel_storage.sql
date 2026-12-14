-- ============================================
-- ORACLE ENGINE — PANEL STORAGE MIGRATION
-- ============================================
-- Adds a storage_path column to panels for Supabase Storage
-- instead of storing base64 data URIs in image_url.
-- Run AFTER 006_rls_complete.sql
-- ============================================

-- ============================================
-- 1. ADD STORAGE PATH COLUMN
-- ============================================
ALTER TABLE panels ADD COLUMN IF NOT EXISTS storage_path VARCHAR(500);

-- ============================================
-- 2. CREATE STORAGE BUCKET (via Supabase dashboard or API)
--    Bucket name: panels
--    Public: true
--    SQL equivalent (requires supabase extension):
--    SELECT supabase_storage.create_bucket('panels', { public: true });
-- ============================================

-- ============================================
-- 3. INDEX FOR STORAGE PATH LOOKUPS
-- ============================================
CREATE INDEX IF NOT EXISTS idx_panels_storage_path ON panels(storage_path);

-- ============================================
-- 4. MIGRATION NOTE
--    To migrate existing base64 panels to storage:
--    1. Read all panels with image_url starting with 'data:'
--    2. Upload base64 content to Supabase Storage bucket 'panels'
--    3. Update storage_path and clear image_url
--    
--    This is a one-time script to be run via Node.js, not SQL.
--    See: docs/SUPABASE_SETUP.md for migration instructions.
-- ============================================