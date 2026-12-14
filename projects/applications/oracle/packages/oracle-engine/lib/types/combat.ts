// ============================================
// COMBAT SYSTEM
// ============================================

export type CombatPhase = 'intent' | 'synthesis' | 'resolution' | 'complete';
export type CombatMode = 'duel' | 'ambush' | 'pve' | 'raid';

export interface CombatIntent {
  id: string;
  characterId: string;
  cellId: string;
  mode: CombatMode;
  actionDescription: string;        // "Strikes with the Brush-Spear, aiming to disarm"
  targetedPlayers: string[];        // player IDs being attacked
  targetedCreatures: string[];      // beast/NPC IDs being attacked
  submittedAt: string;
  expiresAt: string;                // response window deadline
}

export interface CombatResponse {
  intentId: string;
  characterId: string;
  actionDescription: string;        // "Parries and counters with Ink Shield"
  submittedAt: string;
}

export interface CombatSynthesis {
  intentId: string;
  outcomeNarrative: string;         // "The Brush-Spear slips past the guard, grazing the shoulder"
  winnerId: string | null;          // null for draw
  casualties: CombatCasualty[];
  stateChanges: CombatStateChange[];
  itemDamage: ItemDamageReport[];
  panelDescription: string;         // for the Visual Forge
}

export interface CombatCasualty {
  characterId: string;
  outcome: 'wounded' | 'incapacitated' | 'killed' | 'fled' | 'unharmed';
  woundDescription: string | null;  // "deep gash on left arm"
  newStateFlags: string[];          // added to CapabilityBundle.stateFlags
}

export interface CombatStateChange {
  characterId: string;
  addedFlags: string[];
  removedFlags: string[];
}

export interface ItemDamageReport {
  characterId: string;
  itemId: string;
  damageDescription: string;        // "Armor cracked at the shoulder"
  durabilityLost: number;
  isDestroyed: boolean;
}

export interface CombatSession {
  id: string;
  cellId: string;
  mode: CombatMode;
  phase: CombatPhase;
  participants: CombatParticipant[];
  intents: CombatIntent[];
  responses: CombatResponse[];
  synthesis: CombatSynthesis | null;
  panelId: string | null;
  startedAt: string;
  resolvedAt: string | null;
}

export interface CombatParticipant {
  characterId: string;
  type: 'player' | 'npc' | 'beast' | 'boss';
  isAggressor: boolean;
  capabilityBundle: string[];       // simplified list of available combat actions
}

export interface BeastCombatAI {
  id: string;
  name: string;
  behaviorProfile: string;          // "aggressive predator", "cautious ambusher"
  combatCapabilities: string[];
  currentState: string[];           // "enraged", "wounded", "protecting lair"
  lootTags: string[];               // "shadow beast core", "crimson scales"
}

export interface PvPFlag {
  characterId: string;
  isInfamous: boolean;              // attacked unprovoked
  infamyPoints: number;             // resets over time, spawns bounty hunters
  bountyHunterQuests: string[];     // active bounty IDs
  lastPvPActionAt: string;
}

export interface CombatHistory {
  characterId: string;
  totalDuels: number;
  duelWins: number;
  totalAmbushes: number;
  ambushesSurvived: number;
  legendaryKills: string[];         // notable defeated opponents
  nemesisId: string | null;         // most fought rival
}