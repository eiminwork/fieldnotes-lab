// ============================================
// CHARACTER TYPES
// ============================================

export interface Character {
  id: string;
  playerId: string;
  name: string;
  realm: Realm;
  speciesName: string;
  speciesDescription: string;
  speciesRarity: RarityTier;
  innateTraits: string[];
  appearanceDescription: string;
  anchorEmbeddingId: string;
  currentOutfit: Record<string, unknown>;
  capabilityBundle: CapabilityBundle;
  storySummary: string;
  keyEvents: KeyEvent[];
  activeThreads: StoryThread[];
  worldState: Record<string, unknown>;
  currentCellId: string;
  inventory: Inventory;
  equippedItems: Record<string, string>;
  reputationFactions: Record<string, number>;
  globalRenown: string;
  worldEssence: number;
  achievements: Achievement[];
  titles: Title[];
  age: number;
  lifespan: number;
  seasonMarks: SeasonMark[];
  isAlive: boolean;
  isSecluded: boolean;
  secludedSince: string | null;
  seclusionIntention: string | null;
  isBreakthroughAttempt: boolean;
  createdAt: string;
  lastActiveAt: string;
  species: SpeciesInfo;
  storyDNA: StoryDNA;
  appearance: CharacterAppearance;
  reputation: CharacterReputation;
}

export type Realm = 'murim' | 'magic' | 'modern' | 'tower' | 'border';
export type RarityTier = 'common' | 'uncommon' | 'rare' | 'epic' | 'mythic';

export interface SpeciesInfo {
  name: string;
  description: string;
  rarity: string;
  innateTraits: string[];
}

export interface StoryDNA {
  summary: string;
  keyEvents?: KeyEvent[];
  activeThreads: StoryThread[];
  worldState?: Record<string, unknown>;
}

export interface CharacterAppearance {
  baseDescription: string;
  anchorEmbeddingId: string;
  currentOutfit: Record<string, unknown>;
  evolutionHistory?: EvolutionEvent[];
}

export interface CharacterReputation {
  factions: Record<string, number>;
  globalRenown: string;
}

export interface CapabilityBundle {
  innateArts: CapabilityArt[];
  personalArts: CapabilityArt[];
  worldlyOptions: WorldlyOption[];
  companionCommands: CompanionCommand[];
  stateFlags: string[];
}

export interface CapabilityArt {
  id: string;
  name: string;
  description: string;
  inkCost: number;
  cooldownRemaining: number;
}

export interface WorldlyOption {
  id: string;
  name: string;
  description: string;
  condition: string;
  inkCost: number;
}

export interface CompanionCommand {
  id: string;
  name: string;
  description: string;
  companionId: string;
}

export interface Inventory {
  items: InventoryItem[];
  maxSlots: number;
}

export interface InventoryItem {
  itemId: string;
  quantity: number;
  acquiredAt: string;
  isEquipped: boolean;
}

export interface KeyEvent {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  significance: 'minor' | 'major' | 'mythic';
}

export interface StoryThread {
  id: string;
  type: string;
  title: string;
  summary: string;
  status: 'active' | 'completed' | 'failed';
  createdAt: string;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  title?: {
    name: string;
    rarity: string;
  };
  unlockedAt?: string;
}

export interface Title {
  name: string;
  rarity: string;
  acquiredAt: string;
}

export interface SeasonMark {
  id: string;
  name: string;
  yearsAdded: number;
  appliedAt: string;
}

export interface EvolutionEvent {
  stage: number;
  triggerEvent: string;
  newTraits: string[];
  visualPrompt: string;
  occurredAt: string;
}