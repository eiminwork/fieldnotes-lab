/**
 * Supabase Database type definitions for The Oracle Engine.
 * Matches the ACTUAL SQL schema in supabase/migrations/001_initial.sql + 002_economy_v2.sql
 * NOT the fabricated schema that was here before.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      players: {
        Row: {
          id: string;
          email: string;
          password_hash: string;
          display_name: string;
          subscription_tier: string;
          subscription_status: string;
          trial_ends_at: string | null;
          stripe_customer_id: string | null;
          ink_drops: number;
          ink_drops_monthly_allowance: number;
          ink_drops_bonus: number;
          ink_drops_last_reset: string | null;
          character_slots: number;
          active_character_id: string | null;
          is_spectator: boolean;
          created_at: string;
          last_login_at: string;
          // v2 economy columns (migration 002)
          ink_drops_standard: number;
          ink_drops_premium: number;
          ink_drops_masterpiece: number;
          daily_flux_spend_cents: number;
          daily_flux_spend_date: string | null;
          downgraded_to_svg: boolean;
          downgraded_until: string | null;
        };
        Insert: {
          id?: string;
          email: string;
          password_hash: string;
          display_name: string;
          subscription_tier?: string;
          subscription_status?: string;
          trial_ends_at?: string | null;
          stripe_customer_id?: string | null;
          ink_drops?: number;
          ink_drops_monthly_allowance?: number;
          ink_drops_bonus?: number;
          ink_drops_last_reset?: string | null;
          character_slots?: number;
          active_character_id?: string | null;
          is_spectator?: boolean;
          created_at?: string;
          last_login_at?: string;
          ink_drops_standard?: number;
          ink_drops_premium?: number;
          ink_drops_masterpiece?: number;
          daily_flux_spend_cents?: number;
          daily_flux_spend_date?: string | null;
          downgraded_to_svg?: boolean;
          downgraded_until?: string | null;
        };
        Update: {
          id?: string;
          email?: string;
          password_hash?: string;
          display_name?: string;
          subscription_tier?: string;
          subscription_status?: string;
          trial_ends_at?: string | null;
          stripe_customer_id?: string | null;
          ink_drops?: number;
          ink_drops_monthly_allowance?: number;
          ink_drops_bonus?: number;
          ink_drops_last_reset?: string | null;
          character_slots?: number;
          active_character_id?: string | null;
          is_spectator?: boolean;
          created_at?: string;
          last_login_at?: string;
          ink_drops_standard?: number;
          ink_drops_premium?: number;
          ink_drops_masterpiece?: number;
          daily_flux_spend_cents?: number;
          daily_flux_spend_date?: string | null;
          downgraded_to_svg?: boolean;
          downgraded_until?: string | null;
        };
        Relationships: [];
      };
      characters: {
        Row: {
          id: string;
          player_id: string;
          name: string;
          realm: string;
          species_name: string;
          species_description: string;
          species_rarity: string;
          innate_traits: Json;
          appearance_description: string | null;
          anchor_embedding_id: string | null;
          current_outfit: Json;
          capability_bundle: Json;
          story_summary: string;
          key_events: Json;
          active_threads: Json;
          world_state: Json;
          current_cell_id: string;
          inventory: Json;
          equipped_items: Json;
          reputation_factions: Json;
          global_renown: string;
          achievements: Json;
          titles: Json;
          world_essence: number;
          age: number;
          lifespan: number;
          season_marks: Json;
          is_alive: boolean;
          is_secluded: boolean;
          secluded_since: string | null;
          seclusion_intention: string | null;
          is_breakthrough_attempt: boolean;
          created_at: string;
          last_active_at: string;
          // v2 economy columns (migration 002)
          canonical_asset_version: number;
          visual_cache: Json;
          equipment_overlays: Json;
        };
        Insert: {
          id?: string;
          player_id: string;
          name: string;
          realm: string;
          species_name: string;
          species_description: string;
          species_rarity?: string;
          innate_traits?: Json;
          appearance_description?: string | null;
          anchor_embedding_id?: string | null;
          current_outfit?: Json;
          capability_bundle?: Json;
          story_summary?: string;
          key_events?: Json;
          active_threads?: Json;
          world_state?: Json;
          current_cell_id: string;
          inventory?: Json;
          equipped_items?: Json;
          reputation_factions?: Json;
          global_renown?: string;
          achievements?: Json;
          titles?: Json;
          world_essence?: number;
          age?: number;
          lifespan?: number;
          season_marks?: Json;
          is_alive?: boolean;
          is_secluded?: boolean;
          secluded_since?: string | null;
          seclusion_intention?: string | null;
          is_breakthrough_attempt?: boolean;
          created_at?: string;
          last_active_at?: string;
          canonical_asset_version?: number;
          visual_cache?: Json;
          equipment_overlays?: Json;
        };
        Update: {
          id?: string;
          player_id?: string;
          name?: string;
          realm?: string;
          species_name?: string;
          species_description?: string;
          species_rarity?: string;
          innate_traits?: Json;
          appearance_description?: string | null;
          anchor_embedding_id?: string | null;
          current_outfit?: Json;
          capability_bundle?: Json;
          story_summary?: string;
          key_events?: Json;
          active_threads?: Json;
          world_state?: Json;
          current_cell_id?: string;
          inventory?: Json;
          equipped_items?: Json;
          reputation_factions?: Json;
          global_renown?: string;
          achievements?: Json;
          titles?: Json;
          world_essence?: number;
          age?: number;
          lifespan?: number;
          season_marks?: Json;
          is_alive?: boolean;
          is_secluded?: boolean;
          secluded_since?: string | null;
          seclusion_intention?: string | null;
          is_breakthrough_attempt?: boolean;
          created_at?: string;
          last_active_at?: string;
          canonical_asset_version?: number;
          visual_cache?: Json;
          equipment_overlays?: Json;
        };
        Relationships: [
          { foreignKeyName: "characters_player_id_fkey"; columns: ["player_id"]; referencedRelation: "players"; referencedColumns: ["id"] }
        ];
      };
      panels: {
        Row: {
          id: string;
          character_id: string;
          cell_id: string;
          image_url: string | null;
          thumbnail_url: string | null;
          sequence: number;
          description: string;
          tags: Json;
          is_public: boolean;
          perspectives: Json;
          significance: string;
          timestamp: string;
        };
        Insert: {
          id?: string;
          character_id: string;
          cell_id: string;
          image_url?: string | null;
          thumbnail_url?: string | null;
          sequence?: number;
          description: string;
          tags?: Json;
          is_public?: boolean;
          perspectives?: Json;
          significance?: string;
          timestamp?: string;
        };
        Update: {
          id?: string;
          character_id?: string;
          cell_id?: string;
          image_url?: string | null;
          thumbnail_url?: string | null;
          sequence?: number;
          description?: string;
          tags?: Json;
          is_public?: boolean;
          perspectives?: Json;
          significance?: string;
          timestamp?: string;
        };
        Relationships: [
          { foreignKeyName: "panels_character_id_fkey"; columns: ["character_id"]; referencedRelation: "characters"; referencedColumns: ["id"] },
          { foreignKeyName: "panels_cell_id_fkey"; columns: ["cell_id"]; referencedRelation: "cells"; referencedColumns: ["id"] }
        ];
      };
      cells: {
        Row: {
          id: string;
          realm: string;
          name: string;
          description: string;
          terrain: string;
          map_tile_url: string | null;
          reference_images: Json;
          features: Json;
          resource_nodes: Json;
          npcs: Json;
          players_present: Json;
          is_explored: boolean;
          is_dungeon: boolean;
          dungeon_data: Json | null;
          global_overrides: Json;
          world_tension: number;
          created_at: string;
          updated_at: string;
          // v2 columns (migration 002)
          canonical_image_url: string | null;
          terrain_tile_generated: boolean;
        };
        Insert: {
          id: string;
          realm: string;
          name: string;
          description: string;
          terrain?: string;
          map_tile_url?: string | null;
          reference_images?: Json;
          features?: Json;
          resource_nodes?: Json;
          npcs?: Json;
          players_present?: Json;
          is_explored?: boolean;
          is_dungeon?: boolean;
          dungeon_data?: Json | null;
          global_overrides?: Json;
          world_tension?: number;
          created_at?: string;
          updated_at?: string;
          canonical_image_url?: string | null;
          terrain_tile_generated?: boolean;
        };
        Update: {
          id?: string;
          realm?: string;
          name?: string;
          description?: string;
          terrain?: string;
          map_tile_url?: string | null;
          reference_images?: Json;
          features?: Json;
          resource_nodes?: Json;
          npcs?: Json;
          players_present?: Json;
          is_explored?: boolean;
          is_dungeon?: boolean;
          dungeon_data?: Json | null;
          global_overrides?: Json;
          world_tension?: number;
          created_at?: string;
          updated_at?: string;
          canonical_image_url?: string | null;
          terrain_tile_generated?: boolean;
        };
        Relationships: [];
      };
      items: {
        Row: {
          id: string;
          name: string;
          category: string;
          rarity: string;
          description: string;
          realm: string;
          vignette_url: string | null;
          examine_image_url: string | null;
          equipment_slot: string | null;
          capability_grants: Json;
          is_stackable: boolean;
          max_stack: number;
          is_consumed_on_use: boolean;
          on_use_effect: string | null;
          durability: Json | null;
          enhancement: Json | null;
          provenance: Json;
          is_tradable: boolean;
          estimated_value: number;
          tags: Json;
          owner_character_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          category: string;
          rarity?: string;
          description: string;
          realm?: string;
          vignette_url?: string | null;
          examine_image_url?: string | null;
          equipment_slot?: string | null;
          capability_grants?: Json;
          is_stackable?: boolean;
          max_stack?: number;
          is_consumed_on_use?: boolean;
          on_use_effect?: string | null;
          durability?: Json | null;
          enhancement?: Json | null;
          provenance?: Json;
          is_tradable?: boolean;
          estimated_value?: number;
          tags?: Json;
          owner_character_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          category?: string;
          rarity?: string;
          description?: string;
          realm?: string;
          vignette_url?: string | null;
          examine_image_url?: string | null;
          equipment_slot?: string | null;
          capability_grants?: Json;
          is_stackable?: boolean;
          max_stack?: number;
          is_consumed_on_use?: boolean;
          on_use_effect?: string | null;
          durability?: Json | null;
          enhancement?: Json | null;
          provenance?: Json;
          is_tradable?: boolean;
          estimated_value?: number;
          tags?: Json;
          owner_character_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: "items_owner_character_id_fkey"; columns: ["owner_character_id"]; referencedRelation: "characters"; referencedColumns: ["id"] }
        ];
      };
      events: {
        Row: {
          id: string;
          tier: string;
          title: string;
          description: string;
          realm: string;
          affected_cell_ids: Json;
          affected_faction_ids: Json;
          status: string;
          seed_narrative: string;
          voting_options: Json | null;
          votes: Json;
          winning_option_id: string | null;
          resolution_panel_id: string | null;
          rewards: Json;
          created_by: string;
          created_at: string;
          expires_at: string | null;
          resolved_at: string | null;
        };
        Insert: {
          id?: string;
          tier: string;
          title: string;
          description: string;
          realm: string;
          affected_cell_ids?: Json;
          affected_faction_ids?: Json;
          status?: string;
          seed_narrative: string;
          voting_options?: Json | null;
          votes?: Json;
          winning_option_id?: string | null;
          resolution_panel_id?: string | null;
          rewards?: Json;
          created_by?: string;
          created_at?: string;
          expires_at?: string | null;
          resolved_at?: string | null;
        };
        Update: {
          id?: string;
          tier?: string;
          title?: string;
          description?: string;
          realm?: string;
          affected_cell_ids?: Json;
          affected_faction_ids?: Json;
          status?: string;
          seed_narrative?: string;
          voting_options?: Json | null;
          votes?: Json;
          winning_option_id?: string | null;
          resolution_panel_id?: string | null;
          rewards?: Json;
          created_by?: string;
          created_at?: string;
          expires_at?: string | null;
          resolved_at?: string | null;
        };
        Relationships: [];
      };
      world_state: {
        Row: {
          id: string;
          game_year: number;
          game_month: number;
          game_day: number;
          game_hour: number;
          moon_phase: string;
          season: string;
          global_tension: number;
          realm_states: Json;
          global_overrides: Json;
          active_mythic_event: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          game_year?: number;
          game_month?: number;
          game_day?: number;
          game_hour?: number;
          moon_phase?: string;
          season?: string;
          global_tension?: number;
          realm_states?: Json;
          global_overrides?: Json;
          active_mythic_event?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          game_year?: number;
          game_month?: number;
          game_day?: number;
          game_hour?: number;
          moon_phase?: string;
          season?: string;
          global_tension?: number;
          realm_states?: Json;
          global_overrides?: Json;
          active_mythic_event?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      world_chronicles: {
        Row: {
          id: string;
          type: string;
          title: string;
          description: string;
          realm: string;
          caused_by_character_id: string | null;
          panel_id: string | null;
          is_global: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          type: string;
          title: string;
          description: string;
          realm: string;
          caused_by_character_id?: string | null;
          panel_id?: string | null;
          is_global?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          type?: string;
          title?: string;
          description?: string;
          realm?: string;
          caused_by_character_id?: string | null;
          panel_id?: string | null;
          is_global?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      factions: {
        Row: {
          id: string;
          name: string;
          emblem_url: string | null;
          doctrine: string;
          realm: string;
          territory_cell_ids: Json;
          headquarters_cell_id: string;
          treasury: Json;
          members: Json;
          reputation: Json;
          active_quests: Json;
          history: Json;
          founded_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          emblem_url?: string | null;
          doctrine: string;
          realm: string;
          territory_cell_ids?: Json;
          headquarters_cell_id: string;
          treasury?: Json;
          members?: Json;
          reputation?: Json;
          active_quests?: Json;
          history?: Json;
          founded_by: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          emblem_url?: string | null;
          doctrine?: string;
          realm?: string;
          territory_cell_ids?: Json;
          headquarters_cell_id?: string;
          treasury?: Json;
          members?: Json;
          reputation?: Json;
          active_quests?: Json;
          history?: Json;
          founded_by?: string;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: "factions_founded_by_fkey"; columns: ["founded_by"]; referencedRelation: "characters"; referencedColumns: ["id"] }
        ];
      };
      npcs: {
        Row: {
          id: string;
          name: string;
          role: string;
          realm: string;
          home_cell_id: string;
          current_cell_id: string;
          personality_seed: string;
          backstory: string | null;
          visual_anchor_url: string | null;
          capability_bundle: Json;
          relationships: Json;
          is_alive: boolean;
          is_companionable: boolean;
          age: number;
          lifespan: number;
          shop_inventory: Json | null;
          services: Json;
          dialogue_history: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          role: string;
          realm: string;
          home_cell_id: string;
          current_cell_id: string;
          personality_seed: string;
          backstory?: string | null;
          visual_anchor_url?: string | null;
          capability_bundle?: Json;
          relationships?: Json;
          is_alive?: boolean;
          is_companionable?: boolean;
          age?: number;
          lifespan?: number;
          shop_inventory?: Json | null;
          services?: Json;
          dialogue_history?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          role?: string;
          realm?: string;
          home_cell_id?: string;
          current_cell_id?: string;
          personality_seed?: string;
          backstory?: string | null;
          visual_anchor_url?: string | null;
          capability_bundle?: Json;
          relationships?: Json;
          is_alive?: boolean;
          is_companionable?: boolean;
          age?: number;
          lifespan?: number;
          shop_inventory?: Json | null;
          services?: Json;
          dialogue_history?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      beasts: {
        Row: {
          id: string;
          name: string;
          species: string;
          realm: string;
          description: string;
          visual_anchor_url: string | null;
          spawn_cell_id: string;
          is_legendary: boolean;
          is_unique: boolean;
          combat_profile: Json;
          loot_pool: Json;
          behavior_pattern: string | null;
          current_state: Json;
          is_alive: boolean;
        };
        Insert: {
          id?: string;
          name: string;
          species: string;
          realm: string;
          description: string;
          visual_anchor_url?: string | null;
          spawn_cell_id: string;
          is_legendary?: boolean;
          is_unique?: boolean;
          combat_profile: Json;
          loot_pool?: Json;
          behavior_pattern?: string | null;
          current_state?: Json;
          is_alive?: boolean;
        };
        Update: {
          id?: string;
          name?: string;
          species?: string;
          realm?: string;
          description?: string;
          visual_anchor_url?: string | null;
          spawn_cell_id?: string;
          is_legendary?: boolean;
          is_unique?: boolean;
          combat_profile?: Json;
          loot_pool?: Json;
          behavior_pattern?: string | null;
          current_state?: Json;
          is_alive?: boolean;
        };
        Relationships: [];
      };
      companions: {
        Row: {
          id: string;
          owner_character_id: string | null;
          name: string;
          type: string;
          species: string | null;
          description: string | null;
          visual_anchor_url: string | null;
          capability_bundle: Json;
          evolution_stage: number;
          evolution_potential: Json;
          loyalty: number;
          bond_level: number;
          is_present: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          owner_character_id?: string | null;
          name: string;
          type: string;
          species?: string | null;
          description?: string | null;
          visual_anchor_url?: string | null;
          capability_bundle?: Json;
          evolution_stage?: number;
          evolution_potential?: Json;
          loyalty?: number;
          bond_level?: number;
          is_present?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          owner_character_id?: string | null;
          name?: string;
          type?: string;
          species?: string | null;
          description?: string | null;
          visual_anchor_url?: string | null;
          capability_bundle?: Json;
          evolution_stage?: number;
          evolution_potential?: Json;
          loyalty?: number;
          bond_level?: number;
          is_present?: boolean;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: "companions_owner_character_id_fkey"; columns: ["owner_character_id"]; referencedRelation: "characters"; referencedColumns: ["id"] }
        ];
      };
      graves: {
        Row: {
          id: string;
          legacy_record_id: string;
          cell_id: string;
          character_name: string;
          epitaph: string | null;
          image_url: string | null;
          has_eternal_flame: boolean;
          offerings_count: number;
          visitors: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          legacy_record_id: string;
          cell_id: string;
          character_name: string;
          epitaph?: string | null;
          image_url?: string | null;
          has_eternal_flame?: boolean;
          offerings_count?: number;
          visitors?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          legacy_record_id?: string;
          cell_id?: string;
          character_name?: string;
          epitaph?: string | null;
          image_url?: string | null;
          has_eternal_flame?: boolean;
          offerings_count?: number;
          visitors?: Json;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: "graves_legacy_record_id_fkey"; columns: ["legacy_record_id"]; referencedRelation: "legacy_records"; referencedColumns: ["id"] }
        ];
      };
      legacy_records: {
        Row: {
          id: string;
          deceased_character_id: string;
          deceased_player_id: string;
          character_name: string;
          species_name: string | null;
          realm: string;
          cause_of_death: string;
          final_panel_id: string | null;
          last_words: string | null;
          tombstone_text: string | null;
          grave_cell_id: string;
          eternal_flame_active: boolean;
          heirloom_item_ids: Json;
          legend_scroll_ids: Json;
          titles: Json;
          achievements: Json;
          manhua_tome_id: string | null;
          annotations: Json;
          mourned_by: Json;
          died_at: string;
        };
        Insert: {
          id?: string;
          deceased_character_id: string;
          deceased_player_id: string;
          character_name: string;
          species_name?: string | null;
          realm: string;
          cause_of_death: string;
          final_panel_id?: string | null;
          last_words?: string | null;
          tombstone_text?: string | null;
          grave_cell_id: string;
          eternal_flame_active?: boolean;
          heirloom_item_ids?: Json;
          legend_scroll_ids?: Json;
          titles?: Json;
          achievements?: Json;
          manhua_tome_id?: string | null;
          annotations?: Json;
          mourned_by?: Json;
          died_at?: string;
        };
        Update: {
          id?: string;
          deceased_character_id?: string;
          deceased_player_id?: string;
          character_name?: string;
          species_name?: string | null;
          realm?: string;
          cause_of_death?: string;
          final_panel_id?: string | null;
          last_words?: string | null;
          tombstone_text?: string | null;
          grave_cell_id?: string;
          eternal_flame_active?: boolean;
          heirloom_item_ids?: Json;
          legend_scroll_ids?: Json;
          titles?: Json;
          achievements?: Json;
          manhua_tome_id?: string | null;
          annotations?: Json;
          mourned_by?: Json;
          died_at?: string;
        };
        Relationships: [
          { foreignKeyName: "legacy_records_deceased_character_id_fkey"; columns: ["deceased_character_id"]; referencedRelation: "characters"; referencedColumns: ["id"] }
        ];
      };
      parties: {
        Row: {
          id: string;
          leader_character_id: string;
          members: Json;
          name: string | null;
          is_raid_group: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          leader_character_id: string;
          members?: Json;
          name?: string | null;
          is_raid_group?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          leader_character_id?: string;
          members?: Json;
          name?: string | null;
          is_raid_group?: boolean;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: "parties_leader_character_id_fkey"; columns: ["leader_character_id"]; referencedRelation: "characters"; referencedColumns: ["id"] }
        ];
      };
      combat_sessions: {
        Row: {
          id: string;
          cell_id: string;
          mode: string;
          phase: string;
          participants: Json;
          intents: Json;
          responses: Json;
          synthesis: Json | null;
          panel_id: string | null;
          started_at: string;
          resolved_at: string | null;
        };
        Insert: {
          id?: string;
          cell_id: string;
          mode: string;
          phase?: string;
          participants?: Json;
          intents?: Json;
          responses?: Json;
          synthesis?: Json | null;
          panel_id?: string | null;
          started_at?: string;
          resolved_at?: string | null;
        };
        Update: {
          id?: string;
          cell_id?: string;
          mode?: string;
          phase?: string;
          participants?: Json;
          intents?: Json;
          responses?: Json;
          synthesis?: Json | null;
          panel_id?: string | null;
          started_at?: string;
          resolved_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: "combat_sessions_panel_id_fkey"; columns: ["panel_id"]; referencedRelation: "panels"; referencedColumns: ["id"] }
        ];
      };
      auction_listings: {
        Row: {
          id: string;
          seller_character_id: string;
          item_id: string;
          starting_price: number;
          buyout_price: number | null;
          current_bid: number | null;
          highest_bidder_id: string | null;
          status: string;
          listed_at: string;
          expires_at: string;
          transaction_fee: number;
        };
        Insert: {
          id?: string;
          seller_character_id: string;
          item_id: string;
          starting_price: number;
          buyout_price?: number | null;
          current_bid?: number | null;
          highest_bidder_id?: string | null;
          status?: string;
          listed_at?: string;
          expires_at: string;
          transaction_fee?: number;
        };
        Update: {
          id?: string;
          seller_character_id?: string;
          item_id?: string;
          starting_price?: number;
          buyout_price?: number | null;
          current_bid?: number | null;
          highest_bidder_id?: string | null;
          status?: string;
          listed_at?: string;
          expires_at?: string;
          transaction_fee?: number;
        };
        Relationships: [
          { foreignKeyName: "auction_listings_seller_character_id_fkey"; columns: ["seller_character_id"]; referencedRelation: "characters"; referencedColumns: ["id"] },
          { foreignKeyName: "auction_listings_item_id_fkey"; columns: ["item_id"]; referencedRelation: "items"; referencedColumns: ["id"] }
        ];
      };
      manual_progress: {
        Row: {
          id: string;
          manual_id: string;
          manual_name: string;
          character_id: string;
          total_steps: number;
          completed_steps: number;
          step_descriptions: Json;
          master_vision: string | null;
          started_at: string;
          last_studied_at: string;
        };
        Insert: {
          id?: string;
          manual_id: string;
          manual_name: string;
          character_id: string;
          total_steps?: number;
          completed_steps?: number;
          step_descriptions?: Json;
          master_vision?: string | null;
          started_at?: string;
          last_studied_at?: string;
        };
        Update: {
          id?: string;
          manual_id?: string;
          manual_name?: string;
          character_id?: string;
          total_steps?: number;
          completed_steps?: number;
          step_descriptions?: Json;
          master_vision?: string | null;
          started_at?: string;
          last_studied_at?: string;
        };
        Relationships: [
          { foreignKeyName: "manual_progress_character_id_fkey"; columns: ["character_id"]; referencedRelation: "characters"; referencedColumns: ["id"] }
        ];
      };
      player_achievements: {
        Row: {
          id: string;
          character_id: string;
          achievement_name: string;
          achievement_description: string | null;
          title_name: string | null;
          title_rarity: string | null;
          unlocked_at: string;
          panel_id: string | null;
        };
        Insert: {
          id?: string;
          character_id: string;
          achievement_name: string;
          achievement_description?: string | null;
          title_name?: string | null;
          title_rarity?: string | null;
          unlocked_at?: string;
          panel_id?: string | null;
        };
        Update: {
          id?: string;
          character_id?: string;
          achievement_name?: string;
          achievement_description?: string | null;
          title_name?: string | null;
          title_rarity?: string | null;
          unlocked_at?: string;
          panel_id?: string | null;
        };
        Relationships: [
          { foreignKeyName: "player_achievements_character_id_fkey"; columns: ["character_id"]; referencedRelation: "characters"; referencedColumns: ["id"] }
        ];
      };
      rendering_log: {
        Row: {
          id: string;
          player_id: string;
          character_id: string;
          panel_id: string | null;
          tier_used: string;
          marginal_cost_cents: number;
          deduction_type: string;
          is_roulette: boolean;
          routing_reason: string | null;
          guardrail_triggered: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          player_id: string;
          character_id: string;
          panel_id?: string | null;
          tier_used: string;
          marginal_cost_cents: number;
          deduction_type: string;
          is_roulette?: boolean;
          routing_reason?: string | null;
          guardrail_triggered?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          player_id?: string;
          character_id?: string;
          panel_id?: string | null;
          tier_used?: string;
          marginal_cost_cents?: number;
          deduction_type?: string;
          is_roulette?: boolean;
          routing_reason?: string | null;
          guardrail_triggered?: boolean;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: "rendering_log_player_id_fkey"; columns: ["player_id"]; referencedRelation: "players"; referencedColumns: ["id"] }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type Enums<T extends keyof Database["public"]["Enums"]> =
  Database["public"]["Enums"][T];