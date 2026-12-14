// ============================================
// VALIDATION HELPERS (no external dependencies)
// ============================================

export function isValidRealm(realm: unknown): realm is string {
  const validRealms = ['murim', 'magic', 'modern', 'tower', 'border'];
  return typeof realm === 'string' && validRealms.includes(realm);
}

export function isValidRarity(rarity: unknown): rarity is string {
  const validRarities = ['common', 'uncommon', 'rare', 'epic', 'mythic', 'legendary'];
  return typeof rarity === 'string' && validRarities.includes(rarity);
}

export function isValidEventTier(tier: unknown): tier is string {
  const validTiers = ['whisper', 'thread', 'tapestry', 'mythic'];
  return typeof tier === 'string' && validTiers.includes(tier);
}

export function isValidSubscriptionTier(tier: unknown): tier is string {
  const valid = ['free', 'base', 'inkweaver', 'chosen'];
  return typeof tier === 'string' && valid.includes(tier);
}

export function isValidSubscriptionStatus(status: unknown): status is string {
  const valid = ['active', 'past_due', 'canceled', 'trialing', 'frozen'];
  return typeof status === 'string' && valid.includes(status);
}

export function sanitizeString(input: string, maxLength: number = 500): string {
  return input.trim().substring(0, maxLength);
}