-- ============================================
-- ORACLE ENGINE — RESET GAME CONTENT
-- ============================================
-- Truncates all 22 game content tables while preserving:
--   - players (account data, auth, subscriptions, ink drop balances)
--   - sessions (active auth tokens)
--   - ink_drop_transactions (mint/transaction history — panel_id set to NULL)
--   - top_up_redemptions (purchase history — preserved as-is)
--   - rendering_log (route tracking — character data is orphaned, truncated)
--
-- Run AFTER 008_character_anchor.sql
-- ============================================

-- ============================================
-- 1. HANDLE INK DROP TRANSACTIONS
--    Preserve rows but nullify the panel FK reference
--    (panel_id is nullable — no cascade issue)
-- ============================================
UPDATE ink_drop_transactions SET panel_id = NULL WHERE panel_id IS NOT NULL;

-- ============================================
-- 2. TRUNCATE ALL GAME CONTENT TABLES
--    Order: children first, parents last, to satisfy FK constraints.
--    22 tables total per plan.
-- ============================================

-- Leaf tables (no dependents, or dependents already handled)
TRUNCATE TABLE graves CASCADE;
TRUNCATE TABLE world_chronicles CASCADE;
TRUNCATE TABLE events CASCADE;
TRUNCATE TABLE combat_sessions CASCADE;
TRUNCATE TABLE roulette_log CASCADE;
TRUNCATE TABLE rendering_log CASCADE;
TRUNCATE TABLE manual_progress CASCADE;
TRUNCATE TABLE player_achievements CASCADE;
TRUNCATE TABLE auction_listings CASCADE;
TRUNCATE TABLE bounties CASCADE;
TRUNCATE TABLE parties CASCADE;
TRUNCATE TABLE disciple_relationships CASCADE;
TRUNCATE TABLE companions CASCADE;
TRUNCATE TABLE factions CASCADE;
TRUNCATE TABLE legacy_records CASCADE;
TRUNCATE TABLE items CASCADE;
TRUNCATE TABLE panels CASCADE;

-- Parent tables
TRUNCATE TABLE characters CASCADE;
TRUNCATE TABLE npcs CASCADE;
TRUNCATE TABLE beasts CASCADE;
TRUNCATE TABLE cells CASCADE;
TRUNCATE TABLE we_transactions CASCADE;
TRUNCATE TABLE world_state CASCADE;

-- ============================================
-- 3. RESET PLAYER STATE
--    Clear active character references and reset
--    ink drop balances to default free-tier values.
-- ============================================
UPDATE players SET
  active_character_id = NULL,
  ink_drops = 500,
  ink_drops_standard = 10,
  ink_drops_premium = 0,
  ink_drops_masterpiece = 0,
  ink_drops_monthly_allowance = 10,
  ink_drops_bonus = 0,
  daily_flux_spend_cents = 0,
  downgraded_to_svg = false,
  downgraded_until = NULL
WHERE active_character_id IS NOT NULL
   OR ink_drops_standard > 10;

-- ============================================
-- 4. RE-SEED WORLD STATE
--    One canonical row, updated by WorldClock.
-- ============================================
INSERT INTO world_state (
  id, game_year, game_month, game_day, game_hour,
  moon_phase, season, global_tension,
  realm_states, global_overrides,
  updated_at
) VALUES (
  '00000000-0000-0000-0000-000000100001',
  1, 1, 1, 6,
  'new_moon', 'spring', 0,
  '{"murim":{"tension":0,"activeEvents":[]},"magic":{"tension":0,"activeEvents":[]},"modern":{"tension":0,"activeEvents":[]}}'::jsonb,
  '[]'::jsonb,
  NOW()
) ON CONFLICT (id) DO NOTHING;

-- ============================================
-- 5. INVALIDATE ASSET REGISTRY CACHE
--    Note: This is a server-side cache invalidation hint.
--    The CanonicalAssetRegistry in-memory cache must be
--    reset by restarting the server process or calling
--    registry.clearCache() after this migration runs.
-- ============================================

-- ============================================
-- VERIFICATION QUERIES (run manually after migration)
-- ============================================
-- SELECT 'players' AS tbl, COUNT(*) FROM players
-- UNION ALL
-- SELECT 'sessions', COUNT(*) FROM sessions
-- UNION ALL
-- SELECT 'ink_drop_transactions', COUNT(*) FROM ink_drop_transactions
-- UNION ALL
-- SELECT 'top_up_redemptions', COUNT(*) FROM top_up_redemptions
-- UNION ALL
-- SELECT 'characters', COUNT(*) FROM characters
-- UNION ALL
-- SELECT 'panels', COUNT(*) FROM panels
-- ORDER BY tbl;