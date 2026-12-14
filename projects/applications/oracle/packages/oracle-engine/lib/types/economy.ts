// ============================================
// ECONOMY & TRADING
// ============================================

export interface WorldEssenceTransaction {
  id: string;
  fromId: string;                   // player ID or "oracle"
  toId: string;
  amount: number;
  reason: string;                   // "quest_reward", "trade", "auction_house", "bounty"
  referenceId: string | null;       // related item/trade/event ID
  timestamp: string;
}

export interface AuctionListing {
  id: string;
  sellerCharacterId: string;
  itemId: string;
  startingPrice: number;
  buyoutPrice: number | null;
  currentBid: number | null;
  highestBidderId: string | null;
  status: 'active' | 'sold' | 'expired' | 'canceled';
  listedAt: string;
  expiresAt: string;
  transactionFee: number;           // 7% of sale price
}

export interface TowerService {
  id: string;
  name: string;                     // "Storage Expansion", "Divination"
  description: string;
  cost: number;                     // World Essence
  cooldown: string | null;          // "1 per day"
  effect: string;
}

export const TOWER_SERVICES: TowerService[] = [
  {
    id: 'divination',
    name: 'Oracle Divination',
    description: 'Receive a cryptic, personalized panel hinting at your future.',
    cost: 500,
    cooldown: '1 per day',
    effect: 'Generates a prophetic panel with story hints',
  },
  {
    id: 'storage_expansion',
    name: 'Story Pouch Expansion',
    description: 'Expand your inventory by 10 slots.',
    cost: 1000,
    cooldown: null,
    effect: '+10 inventory slots',
  },
  {
    id: 'name_change',
    name: 'Title Inscription',
    description: 'Change your displayed character name.',
    cost: 2000,
    cooldown: '1 per character',
    effect: 'Character name change (name must be unique)',
  },
];

// SUBSCRIPTION_PLANS, INK_DROP_PACKS, COSMETIC_ITEMS, AUCTION_FEE_PERCENT defined in player.ts
