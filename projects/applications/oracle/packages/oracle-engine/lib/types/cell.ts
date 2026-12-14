// ============================================
// WORLD CELL (HEX GRID)
// ============================================

export type CellTerrain =
  | 'plains'
  | 'forest'
  | 'mountain'
  | 'desert'
  | 'swamp'
  | 'water'
  | 'urban'
  | 'ruins'
  | 'void';

export type CellFeatureType =
  | 'settlement'
  | 'dungeon'
  | 'shrine'
  | 'portal'
  | 'resource_node'
  | 'grave'
  | 'landmark'
  | 'faction_hq';

export interface CellFeature {
  id: string;
  type: CellFeatureType;
  name: string;
  description: string;
  imageUrl: string | null;
  ownerFactionId: string | null;
  isDiscoverable: boolean;
  discoveredBy: string[];           // player IDs who've found it
}

export interface ResourceNode {
  id: string;
  type: 'herb' | 'ore' | 'monster_part' | 'data_fragment' | 'essence';
  name: string;                     // "Ghost Ginseng patch", "Shadow Iron vein"
  rarity: 'common' | 'uncommon' | 'rare' | 'epic';
  quantityRemaining: number;        // depletes as harvested
  respawnsAt: string | null;        // ISO date, null if one-time
  gatherRequirement: string | null; // "requires herb sickle", "requires Qi Sense"
}

export interface CellNPC {
  id: string;
  name: string;
  role: string;                     // "blacksmith", "innkeeper", "wandering elder"
  personalitySeed: string;
  imageUrl: string | null;
  relationshipMap: Record<string, number>; // playerId -> disposition (-100 to 100)
  isAlive: boolean;
}

export interface HexCell {
  id: string;                       // hex coordinate e.g., "M-12,8"
  realm: 'murim' | 'magic' | 'modern' | 'tower' | 'border';
  name: string;                     // "Whispering Bamboo Grove"
  description: string;              // canonical text description
  terrain: CellTerrain;
  mapTileUrl: string | null;        // top-down painted tile
  canonicalImageUrl?: string | null; // landscape-only background, no characters
  referenceImages: string[];        // landscape, landmark reference URLs
  features: CellFeature[];
  resourceNodes: ResourceNode[];
  npcs: CellNPC[];
  playersPresent: string[];         // player IDs currently in this cell
  isExplored: boolean;              // has any player revealed fog here
  isDungeon: boolean;
  dungeonData: DungeonData | null;
  globalOverrides: GlobalOverride[];
  worldTension: number;             // 0-100, local tension level
  createdAt: string;
  updatedAt: string;
}

export interface DungeonData {
  theme: string;                    // "forgotten tomb", "crashed spaceship"
  bossName: string;
  bossDescription: string;
  bossCapabilities: string[];       // simplified capability list
  rooms: DungeonRoom[];
  isCleared: boolean;
  clearedBy: string[];              // player/party IDs
  clearedAt: string | null;
  isSealed: boolean;                // requires key to enter
  sealKey: string | null;           // item ID needed to unlock
  rewardPool: DungeonReward[];
}

export interface DungeonRoom {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  challengeType: 'combat' | 'puzzle' | 'trap' | 'narrative' | 'treasure';
  challengeData: Record<string, any>;
  isCleared: boolean;
  connections: string[];            // connected room IDs
}

export interface DungeonReward {
  type: 'material' | 'artifact' | 'legend_scroll' | 'we';
  itemId: string | null;
  quantity: number;
  description: string;
}

export interface GlobalOverride {
  id: string;
  description: string;              // "The sky burns crimson"
  duration: 'temporary' | 'permanent';
  expiresAt: string | null;
  appliedBy: string;                // player ID who caused it
  appliedAt: string;
  affectsLighting: boolean;
  affectsBackground: boolean;
}

export interface WorldMapData {
  cells: Record<string, HexCell>;   // cellId -> cell
  exploredCells: string[];          // IDs visible to this player
  fogOfWar: string[];               // IDs still hidden
}