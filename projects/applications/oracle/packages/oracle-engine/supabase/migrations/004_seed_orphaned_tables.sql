-- ============================================
-- ORACLE ENGINE — SEED ORPHANED TABLES
-- ============================================
-- Populates tables that were defined in 001_initial.sql but never
-- populated by any API route: beasts, companions, world_state, etc.
-- Run AFTER 003_admin_user.sql
-- ============================================

-- ============================================
-- 1. WORLD STATE — one canonical row, updated by WorldClock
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
-- 2. BEASTS — legendary (huntable) and wandering (encounter)
-- ============================================
INSERT INTO beasts (id, name, species, realm, description, spawn_cell_id, is_legendary, is_unique, combat_profile, loot_pool, behavior_pattern, current_state, is_alive) VALUES
(
  '00000000-0000-0000-0000-000000200001',
  'Azure Wind Serpent', 'Storm Wyrm', 'murim',
  'A massive serpent wreathed in azure lightning, said to guard ancient mountain passes.',
  'M-12,5', true, true,
  '{"hp":500,"attack":45,"defense":30,"speed":70,"abilities":["lightning_strike","wind_barrier","storm_rage"],"tier":"epic"}'::jsonb,
  '[{"itemName":"Storm Scale","dropChance":0.8,"minQuantity":1,"maxQuantity":3},{"itemName":"Wyrm Lightning Core","dropChance":0.3,"minQuantity":1,"maxQuantity":1}]'::jsonb,
  'PATROL: Aggressive when wounded, uses lightning strike at range, flees below 20% HP',
  '["roaming"]'::jsonb,
  true
),
(
  '00000000-0000-0000-0000-000000200002',
  'Crystal Lotus Guardian', 'Elemental Construct', 'magic',
  'A crystalline lotus that animates to defend the Glowing Gardens. Shards of prismatic light orbit its petals.',
  'G-8,3', true, true,
  '{"hp":350,"attack":30,"defense":60,"speed":20,"abilities":["petal_shield","prismatic_beam","healing_aura"],"tier":"rare"}'::jsonb,
  '[{"itemName":"Crystal Petal","dropChance":1.0,"minQuantity":2,"maxQuantity":5},{"itemName":"Prismatic Core","dropChance":0.2,"minQuantity":1,"maxQuantity":1}]'::jsonb,
  'STATIONARY: Defensive, uses petal shield on allies, peaceful unless provoked',
  '["guarding"]'::jsonb,
  true
),
(
  '00000000-0000-0000-0000-000000200003',
  'Neon Phantom Hound', 'Data Construct', 'modern',
  'A hound made of corrupted data streams, hunting through server stacks and neon-lit alleyways.',
  'N-4,7', false, false,
  '{"hp":150,"attack":25,"defense":15,"speed":55,"abilities":["data_bite","glitch_phase","pack_call"],"tier":"uncommon"}'::jsonb,
  '[{"itemName":"Corrupted Codex Fragment","dropChance":0.6,"minQuantity":1,"maxQuantity":2}]'::jsonb,
  'PACK: Roams in groups of 2-4, uses glitch phase to ambush, territorial',
  '["hunting"]'::jsonb,
  true
);

-- ============================================
-- 3. COMPANIONS — potential starting/purchasable companions
-- ============================================
-- These have no owner on creation — they become available via shops/events.
INSERT INTO companions (id, owner_character_id, name, type, species, description, capability_bundle, evolution_stage, evolution_potential, loyalty, bond_level, is_present) VALUES
(
  '00000000-0000-0000-0000-000000300001',
  NULL,
  'Ember Fox Kit', 'familiar', 'Fire Fox',
  'A tiny fox whose fur crackles with warm embers. Curious and fiercely loyal.',
  '["warm_embrace","ember_glow","spark_dash"]'::jsonb,
  1,
  '["ember_howl","inferno_aura"]'::jsonb,
  60, 0, true
),
(
  '00000000-0000-0000-0000-000000300002',
  NULL,
  'Jade Cricket', 'spirit', 'Verdant Spirit',
  'A cricket carved from living jade. Its chirps resonate with natural Qi.',
  '["healing_chirp","nature_sense","vitality_boost"]'::jsonb,
  1,
  '["verdant_symphony","jade_rebirth"]'::jsonb,
  40, 0, true
);

-- ============================================
-- 4. DISCIPLE RELATIONSHIPS — system needs at least one for reference
-- ============================================
-- Intentionally empty — disciples form organically through gameplay.
-- This table is correct to be empty until players take disciples.

-- ============================================
-- 5. INK DROP TRANSACTIONS — seed the first "genesis" transaction
-- ============================================
INSERT INTO ink_drop_transactions (id, player_id, amount, reason, previous_balance, new_balance, timestamp)
SELECT
  '00000000-0000-0000-0000-000000400001',
  id, 500, 'GENESIS_BONUS', 0, 500, NOW()
FROM players
WHERE email IN ('recovery-user-1@example.invalid', 'recovery-user-2@example.invalid')
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- 6. WORLD CHRONICLES — seed the first chronicle entry
-- ============================================
INSERT INTO world_chronicles (id, type, title, description, realm, is_global, created_at) VALUES
(
  '00000000-0000-0000-0000-000000500001',
  'WORLD_DAWN',
  'The Oracle Awakens',
  'The world machine stirs to life. Realms solidify. The first cultivators take their first breath in a universe of ink and destiny.',
  'border',
  true,
  NOW()
) ON CONFLICT (id) DO NOTHING;

-- ============================================
-- 7. GRAVES — seed a few legendary NPC graves (canonical)
-- ============================================
INSERT INTO legacy_records (id, deceased_character_id, deceased_player_id, character_name, species_name, realm, cause_of_death, tombstone_text, grave_cell_id, titles, achievements, died_at) VALUES
(
  '00000000-0000-0000-0000-000000600001',
  '00000000-0000-0000-0000-000000600001',
  '00000000-0000-0000-0000-000000000001',
  'Sage of the Falling Leaf', 'Leaf Sage', 'murim',
  'Ascended beyond mortality — faded into the world tree.',
  'Here lies the Sage of the Falling Leaf. They taught that even the smallest leaf can change the course of a river.',
  'M-0,0',
  '["sage","teacher","ancient_one"]'::jsonb,
  '["completed_the_great_cycle","taught_100_disciples"]'::jsonb,
  NOW() - INTERVAL '1 year'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO graves (id, legacy_record_id, cell_id, character_name, epitaph, has_eternal_flame, offerings_count, created_at) VALUES
(
  '00000000-0000-0000-0000-000000700001',
  '00000000-0000-0000-0000-000000600001',
  'M-0,0',
  'Sage of the Falling Leaf',
  'Even the smallest leaf can change the course of a river.',
  true, 42,
  NOW()
) ON CONFLICT (id) DO NOTHING;