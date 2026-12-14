// ============================================
// ITEMS, EQUIPMENT & INVENTORY
// ============================================

export type ItemCategory =
  | 'weapon'
  | 'armor'
  | 'consumable'
  | 'artifact'
  | 'material'
  | 'map'
  | 'key'
  | 'legend_scroll'
  | 'tool'
  | 'cosmetic';

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'mythic' | 'legendary';

export type EquipmentSlot = 'head' | 'body' | 'hands' | 'feet' | 'accessory' | 'weapon' | 'off_hand' | 'artifact_slot';

export interface ItemProvenance {
  originalCreator: string | null;    // player ID or "Oracle"
  previousOwners: string[];         // player IDs
  notableDeeds: string[];           // "slayed the Crimson Dragon", "wielded by Emperor Xu"
  createdAt: string;
}

export interface ItemDurability {
  current: number;                  // 0-100
  max: number;
  isBroken: boolean;
  repairCost: string | null;        // "3 Shadow Iron ingots + 1 Phoenix Tear"
}

export interface ItemEnhancement {
  level: number;                    // 0 = base
  traits: string[];                 // "+1 edge of frost", "bleeds shadow"
  maxLevel: number;
  enhanceCost: string | null;       // materials needed for next level
}

export interface Item {
  id: string;
  name: string;                     // "Brush-Spear of the Forgotten Scholar"
  category: ItemCategory;
  rarity: ItemRarity;
  description: string;              // flavour text
  realm: 'murim' | 'magic' | 'modern' | 'universal';
  vignetteUrl: string | null;       // painted vignette for inventory display
  examineImageUrl: string | null;   // detailed close-up panel
  equipmentSlot: EquipmentSlot | null; // null for non-equippable
  capabilityGrants: string[];       // capability entry IDs unlocked when equipped
  isStackable: boolean;
  maxStack: number;                 // 1 for unique items
  isConsumedOnUse: boolean;
  onUseEffect: string | null;       // narrative effect description
  durability: ItemDurability | null;
  enhancement: ItemEnhancement | null;
  provenance: ItemProvenance;
  isTradable: boolean;
  estimatedValue: number;           // World Essence
  tags: string[];
  createdAt: string;
}

export interface MaterialItem extends Item {
  category: 'material';
  isStackable: true;
  maxStack: 999;
  gatheringSource: string | null;   // "harvested from Ghost Ginseng plants"
  usedInCrafting: string[];         // recipe IDs
}

export interface ConsumableItem extends Item {
  category: 'consumable';
  isConsumedOnUse: true;
  onUseEffect: string;              // "Restores vitality and clears poison"
  charges: number;                  // how many uses remaining
}

export interface WeaponItem extends Item {
  category: 'weapon';
  equipmentSlot: 'weapon' | 'off_hand';
  combatStyle: string;              // "swift brush strikes", "heavy cleaves"
}

export interface ArmorItem extends Item {
  category: 'armor';
  equipmentSlot: 'head' | 'body' | 'hands' | 'feet';
  defenseNarrative: string;         // "deflects minor blows with flowing silk"
}

export interface ArtifactItem extends Item {
  category: 'artifact';
  rarity: 'epic' | 'mythic' | 'legendary';
  equipmentSlot: 'artifact_slot';
  uniquePower: string;              // "paint things into reality for seven heartbeats"
  isOneOfAKind: true;
  loreDescription: string;          // extensive backstory
}

export interface LegendScrollItem extends Item {
  category: 'legend_scroll';
  rarity: 'legendary';
  sourceCharacterId: string;        // the dead player whose memory this holds
  sourceCharacterName: string;
  memoryDescription: string;
  teachesCapability: string | null; // capability entry that may be learned
  isConsumedOnUse: true;
}

export interface CraftingRecipe {
  id: string;
  name: string;                     // "Shadow Iron Greatsword"
  outputItemDescription: string;
  realm: string;
  requiredSkill: string | null;     // "blacksmithing", "alchemy", "enchanting"
  steps: CraftingStep[];
  materialsNeeded: Record<string, number>; // material item name -> quantity
  minSuccessCapabilities: string[]; // capability tags needed
}

export interface CraftingStep {
  order: number;
  instruction: string;              // "Heat the Shadow Iron in a Qi-fueled forge"
  requiredTool: string | null;
  narrativeCheck: string;           // what the Oracle evaluates
}

export interface TradeOffer {
  id: string;
  sellerId: string;
  itemId: string;
  price: number;                    // World Essence
  listedAt: string;
  expiresAt: string;
  status: 'active' | 'completed' | 'canceled' | 'expired';
}

export interface Bounty {
  id: string;
  posterId: string;
  title: string;
  description: string;
  targetCellId: string | null;
  targetCreatureName: string | null;
  targetPlayerId: string | null;
  reward: number;                   // World Essence
  status: 'open' | 'claimed' | 'completed' | 'expired';
  claimedBy: string | null;
  postedAt: string;
  expiresAt: string;
}