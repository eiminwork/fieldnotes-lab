-- ============================================
-- ORACLE ENGINE — COMPLETE RLS POLICIES
-- ============================================
-- Enables Row Level Security on all tables that were
-- previously unprotected and adds appropriate policies.
-- Run AFTER 005_fix_panel_image_url_length.sql
-- ============================================

-- ============================================
-- 1. ENABLE RLS ON ALL TABLES
-- ============================================
ALTER TABLE cells ENABLE ROW LEVEL SECURITY;
ALTER TABLE combat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE factions ENABLE ROW LEVEL SECURITY;
ALTER TABLE npcs ENABLE ROW LEVEL SECURITY;
ALTER TABLE beasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE companions ENABLE ROW LEVEL SECURITY;
ALTER TABLE disciple_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE legacy_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE graves ENABLE ROW LEVEL SECURITY;
ALTER TABLE auction_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE bounties ENABLE ROW LEVEL SECURITY;
ALTER TABLE world_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE we_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ink_drop_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE manual_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE world_chronicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE rendering_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE roulette_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE top_up_redemptions ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 2. CELLS — public read, authenticated write
-- ============================================
CREATE POLICY "Cells are viewable by everyone" ON cells FOR SELECT USING (true);
CREATE POLICY "Authenticated users can update cells" ON cells FOR UPDATE USING (auth.role() = 'authenticated');

-- ============================================
-- 3. COMBAT SESSIONS — participants can read/write
-- ============================================
CREATE POLICY "Players can view own combat sessions" ON combat_sessions FOR SELECT
  USING (participants @> jsonb_build_array(jsonb_build_object('playerId', auth.uid()::text)));
CREATE POLICY "Players can insert combat sessions" ON combat_sessions FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- ============================================
-- 4. EVENTS — public read, oracle writes
-- ============================================
CREATE POLICY "Events are viewable by everyone" ON events FOR SELECT USING (true);
CREATE POLICY "Service role manages events" ON events FOR ALL USING (auth.role() = 'service_role');

-- ============================================
-- 5. FACTIONS — public read, members can update
-- ============================================
CREATE POLICY "Factions are viewable by everyone" ON factions FOR SELECT USING (true);
CREATE POLICY "Faction members can update" ON factions FOR UPDATE
  USING (members @> jsonb_build_array(jsonb_build_object('playerId', auth.uid()::text)));

-- ============================================
-- 6. NPCS — public read
-- ============================================
CREATE POLICY "NPCs are viewable by everyone" ON npcs FOR SELECT USING (true);

-- ============================================
-- 7. BEASTS — public read
-- ============================================
CREATE POLICY "Beasts are viewable by everyone" ON beasts FOR SELECT USING (true);

-- ============================================
-- 8. COMPANIONS — owner can read/write
-- ============================================
CREATE POLICY "Companions viewable by owner" ON companions FOR SELECT
  USING (owner_character_id IN (SELECT id FROM characters WHERE player_id = auth.uid()::uuid));
CREATE POLICY "Companions updatable by owner" ON companions FOR UPDATE
  USING (owner_character_id IN (SELECT id FROM characters WHERE player_id = auth.uid()::uuid));

-- ============================================
-- 9. DISCIPLE RELATIONSHIPS — participants can read
-- ============================================
CREATE POLICY "Disciples viewable by involved parties" ON disciple_relationships FOR SELECT
  USING (
    master_character_id IN (SELECT id FROM characters WHERE player_id = auth.uid()::uuid)
    OR disciple_character_id IN (SELECT id FROM characters WHERE player_id = auth.uid()::uuid)
  );

-- ============================================
-- 10. PARTIES — members can read/write
-- ============================================
CREATE POLICY "Parties viewable by members" ON parties FOR SELECT
  USING (members @> jsonb_build_array(jsonb_build_object('characterId', (SELECT id::text FROM characters WHERE player_id = auth.uid()::uuid LIMIT 1))));
CREATE POLICY "Parties insertable by authenticated" ON parties FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- ============================================
-- 11. LEGACY RECORDS — public read, player's own
-- ============================================
CREATE POLICY "Legacy records viewable by everyone" ON legacy_records FOR SELECT USING (true);
CREATE POLICY "Players can insert own legacy" ON legacy_records FOR INSERT
  WITH CHECK (deceased_player_id = auth.uid()::uuid);

-- ============================================
-- 12. GRAVES — public read
-- ============================================
CREATE POLICY "Graves viewable by everyone" ON graves FOR SELECT USING (true);

-- ============================================
-- 13. AUCTION LISTINGS — public read, seller manages
-- ============================================
CREATE POLICY "Auctions viewable by everyone" ON auction_listings FOR SELECT USING (true);
CREATE POLICY "Sellers can manage own listings" ON auction_listings FOR ALL
  USING (seller_character_id IN (SELECT id FROM characters WHERE player_id = auth.uid()::uuid));

-- ============================================
-- 14. BOUNTIES — public read
-- ============================================
CREATE POLICY "Bounties viewable by everyone" ON bounties FOR SELECT USING (true);

-- ============================================
-- 15. WORLD STATE — public read
-- ============================================
CREATE POLICY "World state viewable by everyone" ON world_state FOR SELECT USING (true);

-- ============================================
-- 16. WE TRANSACTIONS — involved parties can read
-- ============================================
CREATE POLICY "WE transactions viewable by involved" ON we_transactions FOR SELECT
  USING (from_id = auth.uid()::text OR to_id = auth.uid()::text);

-- ============================================
-- 17. INK DROP TRANSACTIONS — player can read own
-- ============================================
CREATE POLICY "Ink transactions viewable by owner" ON ink_drop_transactions FOR SELECT
  USING (player_id = auth.uid()::uuid);

-- ============================================
-- 18. SESSIONS — player can read own
-- ============================================
CREATE POLICY "Sessions viewable by owner" ON sessions FOR SELECT
  USING (player_id = auth.uid()::uuid);

-- ============================================
-- 19. MANUAL PROGRESS — character owner can read/write
-- ============================================
CREATE POLICY "Manual progress viewable by owner" ON manual_progress FOR SELECT
  USING (character_id IN (SELECT id FROM characters WHERE player_id = auth.uid()::uuid));
CREATE POLICY "Manual progress insertable by owner" ON manual_progress FOR INSERT
  WITH CHECK (character_id IN (SELECT id FROM characters WHERE player_id = auth.uid()::uuid));

-- ============================================
-- 20. PLAYER ACHIEVEMENTS — public read (visible on profiles)
-- ============================================
CREATE POLICY "Achievements viewable by everyone" ON player_achievements FOR SELECT USING (true);

-- ============================================
-- 21. WORLD CHRONICLES — public read
-- ============================================
CREATE POLICY "World chronicles viewable by everyone" ON world_chronicles FOR SELECT USING (true);

-- ============================================
-- 22. RENDERING LOG — service role only
-- ============================================
CREATE POLICY "Rendering log service role only" ON rendering_log FOR ALL USING (auth.role() = 'service_role');

-- ============================================
-- 23. ROULETTE LOG — player can read own
-- ============================================
CREATE POLICY "Roulette log viewable by owner" ON roulette_log FOR SELECT
  USING (player_id = auth.uid()::uuid);

-- ============================================
-- 24. TOP-UP REDEMPTIONS — player can read own
-- ============================================
CREATE POLICY "Top-up redemptions viewable by owner" ON top_up_redemptions FOR SELECT
  USING (player_id = auth.uid()::uuid);
CREATE POLICY "Top-up redemptions insertable by service" ON top_up_redemptions FOR INSERT
  WITH CHECK (auth.role() = 'service_role' OR player_id = auth.uid()::uuid);