// ============================================
// NPCs & BEASTS
// ============================================

export type NPCRole =
  | 'blacksmith'
  | 'innkeeper'
  | 'merchant'
  | 'elder'
  | 'guard'
  | 'healer'
  | 'scholar'
  | 'wanderer'
  | 'child'
  | 'beast'
  | 'boss'
  | 'spirit';

export interface NPC {
  id: string;
  name: string;
  role: NPCRole;
  realm: 'murim' | 'magic' | 'modern' | 'tower';
  homeCellId: string;
  currentCellId: string;
  personalitySeed: string;          // "grumpy but secretly generous"
  backstory: string;
  visualAnchorUrl: string | null;
  capabilityBundle: string[];       // simplified list of actions
  relationships: NPCRelationship[];
  isAlive: boolean;
  isCompanionable: boolean;
  age: number;
  lifespan: number;
  shopInventory: string[] | null;   // item IDs if merchant
  services: string[];               // "repair", "enchant", "teach", "heal"
  dialogueHistory: NPCDialogue[];
  createdAt: string;
}

export interface NPCRelationship {
  targetId: string;                 // player or NPC ID
  targetType: 'player' | 'npc' | 'faction';
  disposition: number;              // -100 (hatred) to 100 (devotion)
  history: string[];                // key interaction summaries
}

export interface NPCDialogue {
  id: string;
  speakerId: string;
  content: string;
  timestamp: string;
  wasPlayerAction: boolean;
}

export interface Beast {
  id: string;
  name: string;
  species: string;                  // "Three-Headed Shadow Serpent"
  realm: string;
  description: string;
  visualAnchorUrl: string | null;
  spawnCellId: string;
  isLegendary: boolean;
  isUnique: boolean;                // spawns only once
  combatProfile: BeastCombatProfile;
  lootPool: BeastLootEntry[];
  behaviorPattern: string;          // "territorial ambush predator"
  currentState: string[];           // "enraged", "wounded", "hungry"
  isAlive: boolean;
}

export interface BeastCombatProfile {
  capabilities: string[];
  strengths: string[];              // "venomous bite", "regeneration"
  weaknesses: string[];             // "vulnerable to light arts", "slow turning"
  difficulty: 'minor' | 'moderate' | 'major' | 'mythic';
}

export interface BeastLootEntry {
  itemDescription: string;          // "Shadow Serpent Fang"
  rarity: 'guaranteed' | 'common' | 'uncommon' | 'rare';
  quantity: number;
}