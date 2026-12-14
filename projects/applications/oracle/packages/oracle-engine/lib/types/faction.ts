// ============================================
// FACTIONS & GUILDS
// ============================================

export type FactionRank = 'leader' | 'elder' | 'core' | 'member' | 'initiate';

export interface Faction {
  id: string;
  name: string;                     // "Celestial Sword Sect", "Neon Covenant"
  emblemUrl: string | null;         // AI-generated emblem
  doctrine: string;                 // faction philosophy and rules
  realm: 'murim' | 'magic' | 'modern';
  territoryCellIds: string[];       // cells they control
  headquartersCellId: string;
  treasury: FactionTreasury;
  ranks: FactionRank[];
  members: FactionMember[];
  reputation: Record<string, number>; // otherFactionId -> relationship (-100 to 100)
  activeQuests: string[];           // event IDs
  history: FactionEvent[];
  createdAt: string;
  foundedBy: string;                // player ID of founder
}

export interface FactionMember {
  characterId: string;
  rank: FactionRank;
  joinedAt: string;
  contributions: number;            // quest completions, donations, etc.
  title: string | null;             // faction-specific title, "Sword Saint"
}

export interface FactionTreasury {
  worldEssence: number;
  items: string[];                  // item IDs stored in faction vault
}

export interface FactionEvent {
  id: string;
  type: 'founded' | 'territory_expanded' | 'territory_lost' | 'war_declared' | 'alliance_formed' | 'member_joined' | 'member_left';
  description: string;
  panelId: string | null;
  timestamp: string;
}

export interface FactionCreateRequest {
  founderCharacterId: string;
  name: string;
  doctrine: string;
  headquartersCellId: string;
}

export interface FactionJoinRequest {
  factionId: string;
  characterId: string;
  message: string;                  // roleplay reason
}