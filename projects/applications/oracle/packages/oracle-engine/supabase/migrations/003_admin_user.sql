-- ============================================
-- ORACLE ENGINE — ADMIN USER & SEED DATA
-- ============================================
-- Run AFTER 002_economy_v2.sql
-- ============================================
-- Admin accounts are NOT created via migration.
-- Instead, create an admin account through the normal
-- registration flow at /api/auth/register, then promote
-- it by running:
--
--   UPDATE players SET subscription_tier = 'chosen',
--     ink_drops_standard = 100000, ink_drops_premium = 10000,
--     ink_drops_masterpiece = 1000 WHERE email = 'admin@example.com';
-- ============================================

-- Create a SQL function to reset admin drops
CREATE OR REPLACE FUNCTION reset_admin_drops()
RETURNS void AS $$
BEGIN
  UPDATE players SET
    ink_drops_standard = 100000,
    ink_drops_premium = 10000,
    ink_drops_masterpiece = 1000,
    ink_drops = 100000,
    downgraded_to_svg = false,
    daily_flux_spend_cents = 0
  WHERE email = 'recovery-user-1@example.invalid';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;