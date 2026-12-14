-- ============================================
-- ORACLE ENGINE — COMPLETE DATABASE SCHEMA
-- ============================================
-- Covers all sections of the World Bible
-- ============================================

-- Enums
CREATE TYPE subscription_tier AS ENUM ('free', 'base', 'inkweaver', 'chosen');
CREATE TYPE subscription_status AS ENUM ('active', 'past_due', 'canceled', 'trialing', 'frozen');
CREATE TYPE realm AS ENUM ('murim', 'magic', 'modern', 'tower', 'border');
CREATE TYPE rarity_tier AS ENUM ('common', 'uncommon', 'rare', 'epic', 'mythic');
CREATE TYPE event_tier AS ENUM ('whisper', 'thread', 'tapestry', 'mythic');
CREATE TYPE event_status AS ENUM ('pending', 'active', 'resolved', 'expired');

-- ============================================
-- PLAYERS (Section XXIV: Monetisation)
-- ============================================
CREATE TABLE players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(32) NOT NULL,
  subscription_tier subscription_tier NOT NULL DEFAULT 'free',
  subscription_status subscription_status NOT NULL DEFAULT 'trialing',
  trial_ends_at TIMESTAMPTZ,
  stripe_customer_id VARCHAR(255),
  ink_drops INTEGER NOT NULL DEFAULT 0,
  ink_drops_monthly_allowance INTEGER NOT NULL DEFAULT 0,
  ink_drops_bonus INTEGER NOT NULL DEFAULT 0,
  ink_drops_last_reset TIMESTAMPTZ,
  character_slots INTEGER NOT NULL DEFAULT 1,
  active_character_id UUID,
  is_spectator BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- CHARACTERS (Sections IV, V, VI, XI, XVIII)
-- ============================================
CREATE TABLE characters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  name VARCHAR(32) NOT NULL,
  realm realm NOT NULL,
  species_name VARCHAR(100) NOT NULL,
  species_description TEXT NOT NULL,
  species_rarity rarity_tier NOT NULL DEFAULT 'common',
  innate_traits JSONB NOT NULL DEFAULT '[]'::jsonb,
  appearance_description TEXT,
  anchor_embedding_id VARCHAR(255),
  current_outfit JSONB NOT NULL DEFAULT '{}'::jsonb,
  capability_bundle JSONB NOT NULL DEFAULT '{"innateArts":[],"personalArts":[],"worldlyOptions":[],"companionCommands":[],"stateFlags":[]}'::jsonb,
  story_summary TEXT NOT NULL DEFAULT '',
  key_events JSONB NOT NULL DEFAULT '[]'::jsonb,
  active_threads JSONB NOT NULL DEFAULT '[]'::jsonb,
  world_state JSONB NOT NULL DEFAULT '{}'::jsonb,
  current_cell_id VARCHAR(50) NOT NULL,
  inventory JSONB NOT NULL DEFAULT '{"items":[],"maxSlots":20}'::jsonb,
  equipped_items JSONB NOT NULL DEFAULT '{}'::jsonb,
  reputation_factions JSONB NOT NULL DEFAULT '{}'::jsonb,
  global_renown VARCHAR(20) NOT NULL DEFAULT 'unknown',
  achievements JSONB NOT NULL DEFAULT '[]'::jsonb,
  titles JSONB NOT NULL DEFAULT '[]'::jsonb,
  -- World Essence currency per character
  world_essence INTEGER NOT NULL DEFAULT 0,
  age INTEGER NOT NULL DEFAULT 0,
  lifespan INTEGER NOT NULL DEFAULT 80,
  season_marks JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_alive BOOLEAN NOT NULL DEFAULT true,
  is_secluded BOOLEAN NOT NULL DEFAULT false,
  secluded_since TIMESTAMPTZ,
  seclusion_intention TEXT,
  is_breakthrough_attempt BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- PANELS — MANHUA PAGES (Section III, XXII)
-- ============================================
CREATE TABLE panels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  character_id UUID NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  cell_id VARCHAR(50) NOT NULL,
  image_url VARCHAR(500),
  thumbnail_url VARCHAR(500),
  sequence INTEGER NOT NULL,
  description TEXT NOT NULL,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_public BOOLEAN NOT NULL DEFAULT true,
  perspectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  significance VARCHAR(20) NOT NULL DEFAULT 'minor',
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- HEX CELLS (Section II)
-- ============================================
CREATE TABLE cells (
  id VARCHAR(50) PRIMARY KEY,
  realm realm NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  terrain VARCHAR(30) NOT NULL DEFAULT 'plains',
  map_tile_url VARCHAR(500),
  reference_images JSONB NOT NULL DEFAULT '[]'::jsonb,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  resource_nodes JSONB NOT NULL DEFAULT '[]'::jsonb,
  npcs JSONB NOT NULL DEFAULT '[]'::jsonb,
  players_present JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_explored BOOLEAN NOT NULL DEFAULT false,
  is_dungeon BOOLEAN NOT NULL DEFAULT false,
  dungeon_data JSONB,
  global_overrides JSONB NOT NULL DEFAULT '[]'::jsonb,
  world_tension INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- ITEMS (Sections VI, VII)
-- ============================================
CREATE TABLE items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(200) NOT NULL,
  category VARCHAR(30) NOT NULL,
  rarity VARCHAR(20) NOT NULL DEFAULT 'common',
  description TEXT NOT NULL,
  realm VARCHAR(20) NOT NULL DEFAULT 'universal',
  vignette_url VARCHAR(500),
  examine_image_url VARCHAR(500),
  equipment_slot VARCHAR(20),
  capability_grants JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_stackable BOOLEAN NOT NULL DEFAULT false,
  max_stack INTEGER NOT NULL DEFAULT 1,
  is_consumed_on_use BOOLEAN NOT NULL DEFAULT false,
  on_use_effect TEXT,
  durability JSONB,
  enhancement JSONB,
  provenance JSONB NOT NULL DEFAULT '{"previousOwners":[],"notableDeeds":[]}'::jsonb,
  is_tradable BOOLEAN NOT NULL DEFAULT true,
  estimated_value INTEGER NOT NULL DEFAULT 0,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  owner_character_id UUID REFERENCES characters(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- COMBAT SESSIONS (Section XIV)
-- ============================================
CREATE TABLE combat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cell_id VARCHAR(50) NOT NULL,
  mode VARCHAR(20) NOT NULL,
  phase VARCHAR(20) NOT NULL DEFAULT 'intent',
  participants JSONB NOT NULL DEFAULT '[]'::jsonb,
  intents JSONB NOT NULL DEFAULT '[]'::jsonb,
  responses JSONB NOT NULL DEFAULT '[]'::jsonb,
  synthesis JSONB,
  panel_id UUID REFERENCES panels(id),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ
);

-- ============================================
-- WORLD EVENTS (Section IX)
-- ============================================
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tier event_tier NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  realm VARCHAR(20) NOT NULL,
  affected_cell_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  affected_faction_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  status event_status NOT NULL DEFAULT 'pending',
  seed_narrative TEXT NOT NULL,
  voting_options JSONB,
  votes JSONB NOT NULL DEFAULT '{}'::jsonb,
  winning_option_id VARCHAR(50),
  resolution_panel_id UUID REFERENCES panels(id),
  rewards JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by VARCHAR(50) NOT NULL DEFAULT 'oracle',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ
);

-- ============================================
-- FACTIONS (Section X)
-- ============================================
CREATE TABLE factions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL UNIQUE,
  emblem_url VARCHAR(500),
  doctrine TEXT NOT NULL,
  realm realm NOT NULL,
  territory_cell_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  headquarters_cell_id VARCHAR(50) NOT NULL,
  treasury JSONB NOT NULL DEFAULT '{"worldEssence":0,"items":[]}'::jsonb,
  members JSONB NOT NULL DEFAULT '[]'::jsonb,
  reputation JSONB NOT NULL DEFAULT '{}'::jsonb,
  active_quests JSONB NOT NULL DEFAULT '[]'::jsonb,
  history JSONB NOT NULL DEFAULT '[]'::jsonb,
  founded_by UUID NOT NULL REFERENCES characters(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- NPCs (Section XII)
-- ============================================
CREATE TABLE npcs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  role VARCHAR(30) NOT NULL,
  realm realm NOT NULL,
  home_cell_id VARCHAR(50) NOT NULL,
  current_cell_id VARCHAR(50) NOT NULL,
  personality_seed TEXT NOT NULL,
  backstory TEXT,
  visual_anchor_url VARCHAR(500),
  capability_bundle JSONB NOT NULL DEFAULT '[]'::jsonb,
  relationships JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_alive BOOLEAN NOT NULL DEFAULT true,
  is_companionable BOOLEAN NOT NULL DEFAULT false,
  age INTEGER NOT NULL DEFAULT 0,
  lifespan INTEGER NOT NULL DEFAULT 80,
  shop_inventory JSONB,
  services JSONB NOT NULL DEFAULT '[]'::jsonb,
  dialogue_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- BEASTS (Section XII)
-- ============================================
CREATE TABLE beasts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  species VARCHAR(100) NOT NULL,
  realm realm NOT NULL,
  description TEXT NOT NULL,
  visual_anchor_url VARCHAR(500),
  spawn_cell_id VARCHAR(50) NOT NULL,
  is_legendary BOOLEAN NOT NULL DEFAULT false,
  is_unique BOOLEAN NOT NULL DEFAULT false,
  combat_profile JSONB NOT NULL,
  loot_pool JSONB NOT NULL DEFAULT '[]'::jsonb,
  behavior_pattern TEXT,
  current_state JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_alive BOOLEAN NOT NULL DEFAULT true
);

-- ============================================
-- COMPANIONS (Section XV)
-- ============================================
CREATE TABLE companions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_character_id UUID NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(30) NOT NULL,
  species VARCHAR(100),
  description TEXT,
  visual_anchor_url VARCHAR(500),
  capability_bundle JSONB NOT NULL DEFAULT '[]'::jsonb,
  evolution_stage INTEGER NOT NULL DEFAULT 1,
  evolution_potential JSONB NOT NULL DEFAULT '[]'::jsonb,
  loyalty INTEGER NOT NULL DEFAULT 50,
  bond_level INTEGER NOT NULL DEFAULT 0,
  is_present BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- DISCIPLE RELATIONSHIPS (Section XV)
-- ============================================
CREATE TABLE disciple_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  master_character_id UUID NOT NULL REFERENCES characters(id),
  disciple_character_id UUID NOT NULL REFERENCES characters(id),
  disciple_type VARCHAR(10) NOT NULL DEFAULT 'player',
  teachings_transferred JSONB NOT NULL DEFAULT '[]'::jsonb,
  bond_level INTEGER NOT NULL DEFAULT 0,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- PARTIES (Section XVI)
-- ============================================
CREATE TABLE parties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  leader_character_id UUID NOT NULL REFERENCES characters(id),
  members JSONB NOT NULL DEFAULT '[]'::jsonb,
  name VARCHAR(50),
  is_raid_group BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- LEGACY RECORDS (Section XX)
-- ============================================
CREATE TABLE legacy_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deceased_character_id UUID NOT NULL REFERENCES characters(id),
  deceased_player_id UUID NOT NULL REFERENCES players(id),
  character_name VARCHAR(100) NOT NULL,
  species_name VARCHAR(100),
  realm realm NOT NULL,
  cause_of_death TEXT NOT NULL,
  final_panel_id UUID REFERENCES panels(id),
  last_words TEXT,
  tombstone_text TEXT,
  grave_cell_id VARCHAR(50) NOT NULL,
  eternal_flame_active BOOLEAN NOT NULL DEFAULT false,
  heirloom_item_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  legend_scroll_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  titles JSONB NOT NULL DEFAULT '[]'::jsonb,
  achievements JSONB NOT NULL DEFAULT '[]'::jsonb,
  manhua_tome_id VARCHAR(100),
  annotations JSONB NOT NULL DEFAULT '[]'::jsonb,
  mourned_by JSONB NOT NULL DEFAULT '[]'::jsonb,
  died_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- GRAVES (Section XII, XX)
-- ============================================
CREATE TABLE graves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_record_id UUID NOT NULL REFERENCES legacy_records(id),
  cell_id VARCHAR(50) NOT NULL,
  character_name VARCHAR(100) NOT NULL,
  epitaph TEXT,
  image_url VARCHAR(500),
  has_eternal_flame BOOLEAN NOT NULL DEFAULT false,
  offerings_count INTEGER NOT NULL DEFAULT 0,
  visitors JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- AUCTION LISTINGS (Section VIII)
-- ============================================
CREATE TABLE auction_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_character_id UUID NOT NULL REFERENCES characters(id),
  item_id UUID NOT NULL REFERENCES items(id),
  starting_price INTEGER NOT NULL,
  buyout_price INTEGER,
  current_bid INTEGER,
  highest_bidder_id UUID REFERENCES characters(id),
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  listed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  transaction_fee INTEGER NOT NULL DEFAULT 0
);

-- ============================================
-- BOUNTIES (Section VIII, XIV)
-- ============================================
CREATE TABLE bounties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poster_id UUID NOT NULL REFERENCES characters(id),
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  target_cell_id VARCHAR(50),
  target_creature_name VARCHAR(100),
  target_player_id UUID REFERENCES players(id),
  reward INTEGER NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'open',
  claimed_by UUID REFERENCES characters(id),
  posted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ
);

-- ============================================
-- WORLD STATE (Section XVIII, XXI)
-- ============================================
CREATE TABLE world_state (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_year INTEGER NOT NULL DEFAULT 1,
  game_month INTEGER NOT NULL DEFAULT 1,
  game_day INTEGER NOT NULL DEFAULT 1,
  game_hour INTEGER NOT NULL DEFAULT 6,
  moon_phase VARCHAR(20) NOT NULL DEFAULT 'new_moon',
  season VARCHAR(10) NOT NULL DEFAULT 'spring',
  global_tension INTEGER NOT NULL DEFAULT 0,
  realm_states JSONB NOT NULL DEFAULT '{}'::jsonb,
  global_overrides JSONB NOT NULL DEFAULT '[]'::jsonb,
  active_mythic_event UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- WE TRANSACTIONS (Section VIII)
-- ============================================
CREATE TABLE we_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_id VARCHAR(50) NOT NULL,
  to_id VARCHAR(50) NOT NULL,
  amount INTEGER NOT NULL,
  reason VARCHAR(50) NOT NULL,
  reference_id VARCHAR(50),
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- INK DROP TRANSACTIONS (Section XXIV)
-- ============================================
CREATE TABLE ink_drop_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id),
  amount INTEGER NOT NULL,
  reason VARCHAR(100) NOT NULL,
  panel_id UUID REFERENCES panels(id),
  previous_balance INTEGER NOT NULL,
  new_balance INTEGER NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- SESSIONS
-- ============================================
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  token VARCHAR(500) NOT NULL UNIQUE,
  active_character_id UUID,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- ADDITIONAL TABLES: MANUAL STUDY & ACHIEVEMENTS
-- ============================================

-- Manual Study Progress (Section XX: Murim Manuals)
CREATE TABLE manual_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  manual_id UUID NOT NULL REFERENCES items(id),
  manual_name VARCHAR(200) NOT NULL,
  character_id UUID NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  total_steps INTEGER NOT NULL DEFAULT 5,
  completed_steps INTEGER NOT NULL DEFAULT 0,
  step_descriptions JSONB NOT NULL DEFAULT '[]'::jsonb,
  master_vision TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_studied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Player Achievements (Section XI) — separate tracking table
CREATE TABLE player_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  character_id UUID NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  achievement_name VARCHAR(200) NOT NULL,
  achievement_description TEXT,
  title_name VARCHAR(100),
  title_rarity VARCHAR(20) DEFAULT 'common',
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  panel_id UUID REFERENCES panels(id)
);

-- World Chronicles — broadcastable world events log (Section XXI)
CREATE TABLE world_chronicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type VARCHAR(30) NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  realm VARCHAR(20) NOT NULL,
  caused_by_character_id UUID REFERENCES characters(id),
  panel_id UUID REFERENCES panels(id),
  is_global BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX idx_characters_player_id ON characters(player_id);
CREATE INDEX idx_characters_cell_id ON characters(current_cell_id);
CREATE INDEX idx_panels_character_id ON panels(character_id);
CREATE INDEX idx_panels_cell_id ON panels(cell_id);
CREATE INDEX idx_items_owner ON items(owner_character_id);
CREATE INDEX idx_combat_cell_id ON combat_sessions(cell_id);
CREATE INDEX idx_events_affected ON events USING GIN(affected_cell_ids);
CREATE INDEX idx_npcs_cell ON npcs(current_cell_id);
CREATE INDEX idx_beasts_cell ON beasts(spawn_cell_id);
CREATE INDEX idx_companions_owner ON companions(owner_character_id);
CREATE INDEX idx_legacy_deceased ON legacy_records(deceased_character_id);
CREATE INDEX idx_graves_cell ON graves(cell_id);
CREATE INDEX idx_auctions_status ON auction_listings(status);
CREATE INDEX idx_bounties_status ON bounties(status);
CREATE INDEX idx_manual_progress_character ON manual_progress(character_id);
CREATE INDEX idx_player_achievements_character ON player_achievements(character_id);

-- ============================================
-- RLS POLICIES (optional, for Supabase)
-- ============================================
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE panels ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;

-- Public read for panels (anyone can read public manhua)
CREATE POLICY "Public panels are viewable by everyone" ON panels FOR SELECT USING (is_public = true);

-- Players can read their own data
CREATE POLICY "Players can view own data" ON players FOR SELECT USING (id = auth.uid()::uuid);
CREATE POLICY "Players can update own data" ON players FOR UPDATE USING (id = auth.uid()::uuid);