// ============================================
// PLAYER TYPES — v2.0 Pay-Per-Panel Economy
// ============================================

export interface Player {
  id: string;
  email: string;
  passwordHash?: string;
  displayName: string;
  subscriptionTier: SubscriptionTier;
  subscriptionStatus: SubscriptionStatus;
  trialEndsAt: string | null;
  stripeCustomerId: string | null;
  // Ink Drop balances (v2.0: split by tier type)
  inkDrops: number;                     // Deprecated — kept for backward compat, maps to standard
  inkDropsStandard: number;             // SVG-composed drops ($0.001 cost)
  inkDropsPremium: number;              // Flux drops ($0.08 cost)
  inkDropsMasterpiece: number;          // Flux+Kontext drops ($0.118 cost)
  inkDropsMonthlyAllowance: number;
  inkDropsBonus: number;
  inkDropsLastReset: string | null;
  // Daily spend tracking for cost guardrail
  dailyFluxSpendCents: number;
  dailyFluxSpendDate: string | null;    // ISO date string
  downgradedToSvg: boolean;
  downgradedUntil: string | null;
  characterSlots: number;
  activeCharacterId: string | null;
  isSpectator: boolean;
  createdAt: string;
  lastLoginAt: string;
}

export type SubscriptionTier = 'free' | 'brush_disciple' | 'inkweaver' | 'chosen';
export type SubscriptionStatus = 'active' | 'past_due' | 'canceled' | 'trialing' | 'frozen';

export interface InkDropsInfo {
  current: number;
  standard: number;
  premium: number;
  masterpiece: number;
  monthlyAllowance: number;
  bonusDrops: number;
  lastResetAt: string;
}

export interface PlayerSession {
  id: string;
  playerId: string;
  token: string;
  activeCharacterId: string | null;
  expiresAt: string;
  createdAt: string;
}

export interface PlayerActionPayload {
  characterId: string;
  cellId: string;
  actionText: string;
  selectedCapabilityId: string | null;
  sessionToken: string;
  /** If true, uses a premium drop (Flux) regardless of routing */
  forcePremium?: boolean;
  /** If true, uses a masterpiece drop (Flux+Kontext) */
  forceMasterpiece?: boolean;
  /** If true, this came from the IdeaRoulette */
  isRoulette?: boolean;
}

// ============================================
// v2.0 SUBSCRIPTION TIERS
// ============================================
export interface SubscriptionPlan {
  tier: SubscriptionTier;
  name: string;
  price: number;                  // cents (USD)
  standardDropsPerMonth: number;  // SVG-composed drops
  premiumDropsPerMonth: number;   // Flux drops
  masterpieceDropsPerMonth: number; // Flux+Kontext drops
  baseSlots: number;
  additionalSlotPrice: number;    // cents per extra slot
  features: string[];
}

export const SUBSCRIPTION_PLANS: Record<string, SubscriptionPlan> = {
  brush_disciple: {
    tier: 'brush_disciple',
    name: 'Brush Disciple',
    price: 499,                   // $4.99
    standardDropsPerMonth: 60,
    premiumDropsPerMonth: 0,
    masterpieceDropsPerMonth: 0,
    baseSlots: 1,
    additionalSlotPrice: 499,     // $4.99 per extra slot
    features: [
      '1 character slot ($4.99 each additional)',
      '60 SVG-composed drops/month',
      'Smart routing — no hidden costs',
      'Idea Roulette™',
      'Capped at $0.001/panel marginal cost',
      'Access to all realms',
    ],
  },
  inkweaver: {
    tier: 'inkweaver',
    name: 'Inkweaver',
    price: 1499,                  // $14.99
    standardDropsPerMonth: 500,
    premiumDropsPerMonth: 15,
    masterpieceDropsPerMonth: 0,
    baseSlots: 2,
    additionalSlotPrice: 499,
    features: [
      '2 character slots ($4.99 each additional)',
      '500 SVG-composed drops/month',
      '15 Premium (Flux) drops/month',
      'Idea Roulette™',
      'Priority SVG rendering',
      'Access to all realms',
      'Faction creation',
    ],
  },
  chosen: {
    tier: 'chosen',
    name: 'The Chosen',
    price: 3999,                  // $39.99
    standardDropsPerMonth: 2000,
    premiumDropsPerMonth: 60,
    masterpieceDropsPerMonth: 5,
    baseSlots: 3,
    additionalSlotPrice: 499,
    features: [
      '3 character slots ($4.99 each additional)',
      '2,000 SVG-composed drops/month',
      '60 Premium (Flux) drops/month',
      '5 Masterpiece (Flux+Kontext) drops/month',
      'Idea Roulette™',
      'Priority SVG & Flux rendering',
      'Access to all realms',
      'Faction creation',
      'Eternal Library access',
      'Party system',
      'Masterpiece Token crafting',
    ],
  },
};

// Free tier — no subscription, but can buy top-ups
export const FREE_TIER: Omit<SubscriptionPlan, 'tier' | 'price'> = {
  name: 'Free Ink',
  standardDropsPerMonth: 10,    // 10 free SVG drops to try
  premiumDropsPerMonth: 0,
  masterpieceDropsPerMonth: 0,
  baseSlots: 1,
  additionalSlotPrice: 0,
  features: [
    '1 character slot',
    '10 free SVG-composed drops',
    'Idea Roulette™ (limited)',
    'Purchase top-up packs for more',
  ],
};

// ============================================
// v2.0 TOP-UP PACKS
// ============================================
export interface TopUpPack {
  id: string;
  name: string;
  type: 'standard' | 'premium' | 'masterpiece';
  amount: number;
  price: number;                 // cents (USD)
  description: string;
  costPerDrop: number;           // calculated: price / amount
}

export const TOP_UP_PACKS: TopUpPack[] = [
  // Standard Packs (SVG-composed, smart-routed)
  { id: 'standard_100', name: 'Standard Pack', type: 'standard', amount: 100, price: 400, description: '100 SVG-composed actions', costPerDrop: 4 },
  { id: 'standard_300', name: 'Standard Pack (x3)', type: 'standard', amount: 300, price: 1000, description: '300 SVG-composed actions (save $2)', costPerDrop: 3.33 },
  { id: 'standard_1000', name: 'Standard Pack (x10)', type: 'standard', amount: 1000, price: 3000, description: '1000 SVG-composed actions (save $10)', costPerDrop: 3 },
  // Premium Packs (Flux)
  { id: 'premium_50', name: 'Premium Pack', type: 'premium', amount: 50, price: 600, description: '50 Flux-generated panels', costPerDrop: 12 },
  { id: 'premium_150', name: 'Premium Pack (x3)', type: 'premium', amount: 150, price: 1500, description: '150 Flux panels (save $3)', costPerDrop: 10 },
  { id: 'premium_500', name: 'Premium Pack (x10)', type: 'premium', amount: 500, price: 4500, description: '500 Flux panels (save $15)', costPerDrop: 9 },
  // Masterpiece Packs (Flux+Kontext)
  { id: 'masterpiece_20', name: 'Masterpiece Pack', type: 'masterpiece', amount: 20, price: 400, description: '20 Flux+Kontext masterpieces', costPerDrop: 20 },
  { id: 'masterpiece_60', name: 'Masterpiece Pack (x3)', type: 'masterpiece', amount: 60, price: 1000, description: '60 Flux+Kontext (save $2)', costPerDrop: 16.67 },
  { id: 'masterpiece_200', name: 'Masterpiece Pack (x10)', type: 'masterpiece', amount: 200, price: 3000, description: '200 Flux+Kontext (save $10)', costPerDrop: 15 },
];

// Deprecated — kept for backward compat
export const INK_DROP_PACKS = [
  { id: 'pack_500', name: '500 Ink Drops', amount: 500, price: 199, bonus: 0 },
  { id: 'pack_1200', name: '1200 Ink Drops', amount: 1200, price: 399, bonus: 0 },
  { id: 'pack_3000', name: '3000 Ink Drops', amount: 3000, price: 899, bonus: 50 },
  { id: 'pack_7000', name: '7000 Ink Drops', amount: 7000, price: 1899, bonus: 200 },
  { id: 'pack_15000', name: '15000 Ink Drops', amount: 15000, price: 3499, bonus: 500 },
];

export const COSMETIC_ITEMS = [
  { id: 'cosm_frame_gold', name: 'Gold Panel Frame', price: 499, description: 'Golden decorative frame for your manhua panels' },
  { id: 'cosm_frame_jade', name: 'Jade Panel Frame', price: 499, description: 'Jade decorative frame for your manhua panels' },
  { id: 'cosm_frame_void', name: 'Void Panel Frame', price: 799, description: 'Mysterious void frame for your manhua panels' },
  { id: 'cosm_title_ancient', name: 'Ancient Title Scroll', price: 999, description: 'Unlocks a special ancient title style' },
  { id: 'cosm_portrait_frame', name: 'Portrait Frame', price: 699, description: 'Decorative frame for your character portrait' },
];

export const AUCTION_FEE_PERCENT = 5;