// ============================================
// EVENTS & WORLD OCCURRENCES
// ============================================

export type EventTier = 'whisper' | 'thread' | 'tapestry' | 'mythic';
export type EventStatus = 'pending' | 'active' | 'resolved' | 'expired';
export type VoteOption = { id: string; description: string; consequences: string };

export interface OracleEvent {
  id: string;
  tier: EventTier;
  title: string;
  description: string;
  realm: 'murim' | 'magic' | 'modern' | 'tower' | 'all';
  affectedCellIds: string[];
  affectedFactionIds: string[];
  status: EventStatus;
  seedNarrative: string;            // initial hook provided to players
  votingOptions: VoteOption[] | null;
  votes: Record<string, string>;    // playerId -> optionId
  winningOptionId: string | null;
  resolutionPanelId: string | null;
  rewards: EventReward[];
  createdBy: string;                // "oracle" or player ID
  createdAt: string;
  expiresAt: string | null;
  resolvedAt: string | null;
}

export interface EventReward {
  type: 'world_essence' | 'item' | 'title' | 'reputation' | 'capability' | 'ink_drops';
  amount?: number;
  itemId?: string;
  titleName?: string;
  description: string;
  recipientIds: string[];           // character IDs, empty = all participants
}

export interface WorldTensionIndex {
  global: number;                   // 0-100
  perRealm: Record<string, number>; // murim, magic, modern
  modifiers: TensionModifier[];
  lastUpdatedAt: string;
}

export interface TensionModifier {
  source: string;                   // "faction war", "mythic beast spawn", "player action"
  value: number;                    // positive = more tension, negative = less
  duration: 'temporary' | 'permanent' | 'decaying';
  expiresAt: string | null;
}

export interface ScheduledEvent {
  id: string;
  type: 'festival' | 'migration' | 'eclipse' | 'conjunction' | 'tournament';
  name: string;
  description: string;
  occursAt: string;                 // game-time ISO
  repeatsEvery: string | null;      // cron-like: "1 month", "2 years"
  realm: string;
}