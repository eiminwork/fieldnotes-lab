-- ============================================
-- ORACLE ENGINE — v2.0 ECONOMY MIGRATION
-- ============================================
-- Adds:
--   - Split ink drop balances (Standard, Premium, Masterpiece)
--   - Daily flux spend tracking for cost guardrail
--   - New subscription tier enum values
--   - Marginal cost logging
--   - IdeaRoulette analytics
-- ============================================

-- ============================================
-- 1. UPDATE ENUMS
-- ============================================
ALTER TYPE subscription_tier ADD VALUE IF NOT EXISTS 'brush_disciple';
ALTER TYPE subscription_tier ADD VALUE IF NOT EXISTS 'inkweaver';
ALTER TYPE subscription_tier ADD VALUE IF NOT EXISTS 'chosen';

-- ============================================
-- 2. ADD NEW COLUMNS TO PLAYERS
-- ============================================
ALTER TABLE players ADD COLUMN IF NOT EXISTS ink_drops_standard INTEGER NOT NULL DEFAULT 0;
ALTER TABLE players ADD COLUMN IF NOT EXISTS ink_drops_premium INTEGER NOT NULL DEFAULT 0;
ALTER TABLE players ADD COLUMN IF NOT EXISTS ink_drops_masterpiece INTEGER NOT NULL DEFAULT 0;
ALTER TABLE players ADD COLUMN IF NOT EXISTS daily_flux_spend_cents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE players ADD COLUMN IF NOT EXISTS daily_flux_spend_date VARCHAR(20);
ALTER TABLE players ADD COLUMN IF NOT EXISTS downgraded_to_svg BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE players ADD COLUMN IF NOT EXISTS downgraded_until TIMESTAMPTZ;

-- ============================================
-- 3. ADD CANONICAL FIELDS TO CHARACTERS
-- ============================================
ALTER TABLE characters ADD COLUMN IF NOT EXISTS canonical_asset_version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE characters ADD COLUMN IF NOT EXISTS visual_cache JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE characters ADD COLUMN IF NOT EXISTS equipment_overlays JSONB NOT NULL DEFAULT '{}'::jsonb;

-- ============================================
-- 4. ADD CANONICAL FIELDS TO CELLS
-- ============================================
ALTER TABLE cells ADD COLUMN IF NOT EXISTS canonical_image_url VARCHAR(500);
ALTER TABLE cells ADD COLUMN IF NOT EXISTS terrain_tile_generated BOOLEAN NOT NULL DEFAULT false;

-- ============================================
-- 5. ROUTING LOG TABLE — for P&L analysis
-- ============================================
CREATE TABLE IF NOT EXISTS rendering_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id),
  character_id UUID NOT NULL REFERENCES characters(id),
  panel_id UUID REFERENCES panels(id),
  tier_used VARCHAR(20) NOT NULL,           -- 'standard' | 'premium' | 'masterpiece'
  marginal_cost_cents INTEGER NOT NULL,
  deduction_type VARCHAR(20) NOT NULL,      -- 'standard' | 'premium' | 'masterpiece'
  is_roulette BOOLEAN NOT NULL DEFAULT false,
  routing_reason TEXT,
  guardrail_triggered BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- 6. IDEA ROULETTE LOG
-- ============================================
CREATE TABLE IF NOT EXISTS roulette_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id),
  character_id UUID NOT NULL REFERENCES characters(id),
  suggestions JSONB NOT NULL DEFAULT '[]'::jsonb,
  selected_index INTEGER,
  selected_action TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- 7. TOP-UP REDEMPTIONS
-- ============================================
CREATE TABLE IF NOT EXISTS top_up_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id),
  stripe_session_id VARCHAR(255),
  pack_id VARCHAR(50) NOT NULL,
  drop_type VARCHAR(20) NOT NULL,           -- 'standard' | 'premium' | 'masterpiece'
  amount INTEGER NOT NULL,
  price_cents INTEGER NOT NULL,
  redeemed BOOLEAN NOT NULL DEFAULT false,
  redeemed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- 8. INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_rendering_log_player ON rendering_log(player_id);
CREATE INDEX IF NOT EXISTS idx_rendering_log_date ON rendering_log(created_at);
CREATE INDEX IF NOT EXISTS idx_rendering_log_tier ON rendering_log(tier_used);
CREATE INDEX IF NOT EXISTS idx_roulette_log_player ON roulette_log(player_id);
CREATE INDEX IF NOT EXISTS idx_top_up_player ON top_up_redemptions(player_id);

-- ============================================
-- 9. MIGRATE EXISTING ink_drops TO ink_drops_standard
-- ============================================
-- For existing players, migrate their legacy ink_drops balance to the new system
UPDATE players SET
  ink_drops_standard = ink_drops,
  ink_drops_premium = 0,
  ink_drops_masterpiece = 0,
  daily_flux_spend_cents = 0,
  downgraded_to_svg = false
WHERE ink_drops_standard = 0 AND ink_drops > 0;

-- For free-tier players giving initial drops
UPDATE players SET
  ink_drops_standard = 10
WHERE ink_drops_standard = 0 AND subscription_tier = 'free';