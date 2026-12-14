// ============================================
// WORLD STATE & TOWER
// ============================================

import type { TomeAnnotation } from './legacy';

export interface WorldState {
  id: string;
  gameTime: GameTime;
  globalTension: number;            // 0-100
  realmStates: Record<string, RealmState>;
  globalOverrides: GlobalWorldOverride[];
  scheduledEvents: string[];        // event IDs
  activeMythicEvent: string | null;
  worldTierAverages: TierStatistics;
}

export interface GameTime {
  currentYear: number;
  currentMonth: number;
  currentDay: number;
  currentHour: number;
  moonPhase: string;
  season: 'spring' | 'summer' | 'autumn' | 'winter';
  realTimestamp: string;
}

export interface RealmState {
  name: string;                     // "murim", "magic", "modern"
  description: string;
  totalCells: number;
  exploredCells: number;
  activeFactions: number;
  totalPlayers: number;
  dominantFactionId: string | null;
  worldTension: number;
  activeEvents: string[];
}

export interface GlobalWorldOverride {
  id: string;
  description: string;              // "The sky burns crimson across all Murim"
  realm: string;
  causedByCharacterId: string;
  causedByEventId: string;
  isPermanent: boolean;
  expiresAt: string | null;
  appliedAt: string;
}

export interface TierStatistics {
  mythic: number;                   // count of current mythic-tier characters
  epic: number;
  rare: number;
  uncommon: number;
  common: number;
}

// ============================================
// TOWER
// ============================================

export type TowerFloor =
  | 'concourse'
  | 'eternal_library'
  | 'hall_of_waiting'
  | 'graveyard_of_heroes'
  | 'nexus';

export interface TowerPlayer {
  characterId: string;
  characterName: string;
  realm: string;
  titles: string[];
  isPresent: boolean;               // currently in the Tower
  currentFloor: TowerFloor | null;
}

export interface EternalTome {
  id: string;
  legacyRecordId: string;
  characterName: string;
  realm: string;
  panelCount: number;
  thumbnailUrl: string;
  summary: string;
  annotations: TomeAnnotation[];
  viewedBy: number;
  featured: boolean;
}

export interface TowerAnnouncement {
  id: string;
  type: 'death' | 'achievement' | 'event' | 'election' | 'global_override';
  message: string;
  relatedCharacterId: string | null;
  relatedEventId: string | null;
  panelUrl: string | null;
  postedAt: string;
}

export interface DivinationResult {
  characterId: string;
  propheticPanelUrl: string;
  crypticMessage: string;
  hints: string[];                  // potential story threads revealed
  generatedAt: string;
  expiresAt: string;                // 1 day cooldown
}

export interface SeclusionRecord {
  characterId: string;
  enteredAt: string;
  expectedReturnAt: string | null;
  intention: string | null;         // "attempting breakthrough to Nascent Soul"
  isBreakThroughAttempt: boolean;
  visitors: SeclusionVisitor[];
}

export interface SeclusionVisitor {
  characterId: string;
  message: string;
  visitedAt: string;
}

export interface SeclusionMontage {
  characterId: string;
  montagePanelUrl: string;
  insights: string[];               // new capability ideas unlocked
  timeElapsed: string;
  result: string;                   // narrative summary of seclusion
}