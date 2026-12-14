// ============================================
// STANDARDIZED API RESPONSE TYPES
// ============================================

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    timestamp: string;
  };
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AuthResponse {
  playerId: string;
  token: string;
  activeCharacterId: string | null;
  displayName: string;
  subscriptionTier: string;
  subscriptionStatus: string;
  trialEndsAt: string | null;
  inkDrops: {
    current: number;
    monthlyAllowance: number;
    bonusDrops: number;
    lastResetAt: string;
  };
  characterSlots: number;
  characterIds: string[];
}

export interface ErrorCodes {
  INVALID_INPUT: 'INVALID_INPUT';
  WEAK_PASSWORD: 'WEAK_PASSWORD';
  EMAIL_TAKEN: 'EMAIL_TAKEN';
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS';
  UNAUTHORIZED: 'UNAUTHORIZED';
  SESSION_EXPIRED: 'SESSION_EXPIRED';
  SESSION_INVALID: 'SESSION_INVALID';
  CHARACTER_NOT_FOUND: 'CHARACTER_NOT_FOUND';
  CHARACTER_DEAD: 'CHARACTER_DEAD';
  CHARACTER_CREATION_FAILED: 'CHARACTER_CREATION_FAILED';
  INSUFFICIENT_INK_DROPS: 'INSUFFICIENT_INK_DROPS';
  UNSAFE_ACTION: 'UNSAFE_ACTION';
  CELL_NOT_FOUND: 'CELL_NOT_FOUND';
  INSUFFICIENT_WE: 'INSUFFICIENT_WE';
  TRADE_FAILED: 'TRADE_FAILED';
  FACTION_NOT_FOUND: 'FACTION_NOT_FOUND';
  ALREADY_IN_FACTION: 'ALREADY_IN_FACTION';
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS';
  INTERNAL_ERROR: 'INTERNAL_ERROR';
  NOT_IMPLEMENTED: 'NOT_IMPLEMENTED';
}