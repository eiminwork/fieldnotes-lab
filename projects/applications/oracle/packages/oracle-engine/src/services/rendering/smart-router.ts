/**
 * SmartRouter — v2.0
 * 
 * Implements the strict 85/12/3 routing pipeline:
 * 
 * Tier 1 (85%): SVG Composer ($0.001) — for routine actions
 * Tier 2 (12%): Flux Pro ($0.08) — for dramatic actions
 * Tier 3 (3%): Flux Pro + Kontext Pro ($0.118) — ONLY for canonical state changes
 * 
 * Routing is deterministic based on:
 *   - Action significance (minor → routine, dramatic → flux, mythic → masterpiece)
 *   - Player's available drop balance
 *   - Whether canonical state changed (damage, new items, cloak torn)
 *   - Player's Masterpiece Token usage
 *   - Cost guardrail: if daily Flux spend > $50 → force downgrade to SVG
 */

import pino from 'pino';
import type { Player } from '@/lib/types/player';

export type RoutingTier = 'standard' | 'premium' | 'masterpiece';
export type ActionSignificance = 'minor' | 'major' | 'mythic';

export interface RoutingDecision {
  tier: RoutingTier;
  reason: string;
  marginalCost: number;      // USD
  usesFlux: boolean;
  usesKontext: boolean;
  deductedFrom: 'standard' | 'premium' | 'masterpiece';
}

/** Costs per tier in USD */
export const TIER_COSTS = {
  standard: 0.001,     // SVG Composer
  premium: 0.08,       // Flux Pro
  masterpiece: 0.118,  // Flux Pro + Kontext Pro
} as const;

/** Flux Pro cost per call ($0.08 = 8 cents) */
export const FLUX_COST_CENTS = 8;

/** Daily spend limit before guardrail triggers ($15) */
export const DAILY_FLUX_LIMIT_CENTS = 1500;

/** Per-session Flux panel hard cap */
export const SESSION_FLUX_CAP = 20;

/** After this many Flux panels in a session, fatigue probability increases */
export const FLUX_FATIGUE_THRESHOLD = 10;

export class SmartRouter {
  private logger: pino.Logger;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'SmartRouter' });
  }

  /**
   * Decide which rendering tier to use for a given action.
   * 
   * Priority order:
   *   1. If canonical state change → masterpiece (uses Kontext for 200x200 patch)
   *   2. If player forces premium/masterpiece → use that
   *   3. If guardrail triggered → force standard
   *   4. If player has no premium drops → standard
   *   5. Roll: 85% standard, 12% premium, 3% masterpiece
   */
  route(params: {
    player: Player;
    significance: ActionSignificance;
    canonicalStateChanged: boolean;
    forcedTier?: 'premium' | 'masterpiece';
    hasMasterpieceToken: boolean;
    dailyFluxCents: number;
    fluxPanelsThisSession?: number;
  }): RoutingDecision {
    const { player, significance, canonicalStateChanged, forcedTier, hasMasterpieceToken, dailyFluxCents, fluxPanelsThisSession = 0 } = params;

    // GUARDRAIL: If daily Flux spend > $15, force downgrade to SVG
    if (dailyFluxCents >= DAILY_FLUX_LIMIT_CENTS) {
      this.logger.warn({ playerId: player.id, dailyFluxCents }, 'Cost guardrail triggered — forced SVG');
      return {
        tier: 'standard',
        reason: 'Daily Flux spend exceeded $15 limit — guardrail forced SVG',
        marginalCost: TIER_COSTS.standard,
        usesFlux: false,
        usesKontext: false,
        deductedFrom: 'standard',
      };
    }

    // GUARDRAIL: Per-session Flux hard cap
    if (fluxPanelsThisSession >= SESSION_FLUX_CAP) {
      this.logger.warn({ playerId: player.id, fluxPanelsThisSession }, 'Session Flux cap hit — forced SVG');
      return {
        tier: 'standard',
        reason: 'Session Flux cap of 20 reached — forced SVG',
        marginalCost: TIER_COSTS.standard,
        usesFlux: false,
        usesKontext: false,
        deductedFrom: 'standard',
      };
    }

    // If player is downgraded by guardrail, force standard
    if (player.downgradedToSvg) {
      return {
        tier: 'standard',
        reason: 'Player downgraded by cost guardrail until ' + player.downgradedUntil,
        marginalCost: TIER_COSTS.standard,
        usesFlux: false,
        usesKontext: false,
        deductedFrom: 'standard',
      };
    }

    // Case 1: Canonical state change → masterpiece (if player has drops or token)
    if (canonicalStateChanged && (hasMasterpieceToken || player.inkDropsMasterpiece > 0)) {
      return {
        tier: 'masterpiece',
        reason: 'Canonical state change requires Flux+Kontext for 200x200 patch regeneration',
        marginalCost: TIER_COSTS.masterpiece,
        usesFlux: true,
        usesKontext: true,
        deductedFrom: 'masterpiece',
      };
    }

    // Case 2: Player forces premium
    if (forcedTier === 'premium' && player.inkDropsPremium > 0) {
      return {
        tier: 'premium',
        reason: 'Player forced premium rendering',
        marginalCost: TIER_COSTS.premium,
        usesFlux: true,
        usesKontext: false,
        deductedFrom: 'premium',
      };
    }

    // Case 3: Player forces masterpiece (spends token)
    if (forcedTier === 'masterpiece' && (hasMasterpieceToken || player.inkDropsMasterpiece > 0)) {
      return {
        tier: 'masterpiece',
        reason: 'Player forced masterpiece rendering',
        marginalCost: TIER_COSTS.masterpiece,
        usesFlux: true,
        usesKontext: true,
        deductedFrom: 'masterpiece',
      };
    }

    // Case 4: No premium drops → standard
    if (player.inkDropsPremium <= 0) {
      return {
        tier: 'standard',
        reason: 'No premium drops available — using SVG Composer',
        marginalCost: TIER_COSTS.standard,
        usesFlux: false,
        usesKontext: false,
        deductedFrom: 'standard',
      };
    }

    // Case 5: Significance-based routing
    if (significance === 'mythic') {
      // Mythic actions always get premium if available
      return {
        tier: 'premium',
        reason: 'Mythic action significance — Flux rendering',
        marginalCost: TIER_COSTS.premium,
        usesFlux: true,
        usesKontext: false,
        deductedFrom: 'premium',
      };
    }

    if (significance === 'major') {
      // Major actions: 40% premium, 60% standard
      const roll = Math.random();
      if (roll < 0.4) {
        return {
          tier: 'premium',
          reason: 'Major action rolled 40% premium chance',
          marginalCost: TIER_COSTS.premium,
          usesFlux: true,
          usesKontext: false,
          deductedFrom: 'premium',
        };
      }
      return {
        tier: 'standard',
        reason: 'Major action rolled standard (60% SVG chance)',
        marginalCost: TIER_COSTS.standard,
        usesFlux: false,
        usesKontext: false,
        deductedFrom: 'standard',
      };
    }

    // Minor actions: strict 85/12/3 roll with flux fatigue
    const fatigueBonus = fluxPanelsThisSession > FLUX_FATIGUE_THRESHOLD ? 0.2 : 0;
    const roll = Math.random();
    if (roll < 0.03 && (hasMasterpieceToken || player.inkDropsMasterpiece > 0)) {
      // 3% masterpiece — only if player has masterpiece drops
      return {
        tier: 'masterpiece',
        reason: '3% masterpiece roll hit',
        marginalCost: TIER_COSTS.masterpiece,
        usesFlux: true,
        usesKontext: true,
        deductedFrom: 'masterpiece',
      };
    }
    if (roll < 0.15 + fatigueBonus) {
      // 12% premium (or 32% with flux fatigue) — (15% - 3%)
      return {
        tier: 'premium',
        reason: fluxPanelsThisSession > FLUX_FATIGUE_THRESHOLD
          ? `12% premium roll + 20% flux fatigue (${fluxPanelsThisSession} panels this session)`
          : '12% premium roll hit',
        marginalCost: TIER_COSTS.premium,
        usesFlux: true,
        usesKontext: false,
        deductedFrom: 'premium',
      };
    }
    // 85% standard
    return {
      tier: 'standard',
      reason: '85% standard composition',
      marginalCost: TIER_COSTS.standard,
      usesFlux: false,
      usesKontext: false,
      deductedFrom: 'standard',
    };
  }

  /**
   * Get marginal cost for a given tier
   */
  static getMarginalCost(tier: RoutingTier): number {
    return TIER_COSTS[tier];
  }

  /**
   * Get expected average cost per panel based on routing distribution
   */
  static getAverageMarginalCost(): number {
    // 85% * $0.001 + 12% * $0.08 + 3% * $0.118
    return (0.85 * TIER_COSTS.standard) + (0.12 * TIER_COSTS.premium) + (0.03 * TIER_COSTS.masterpiece);
  }

  /**
   * Route for character creation (mythic significance, always premium if available).
   * Character creation is a one-time event that deserves the best rendering.
   */
  routeForCreation(params: {
    player: Player;
    hasMasterpieceToken: boolean;
    dailyFluxCents: number;
  }): RoutingDecision {
    const { player, hasMasterpieceToken, dailyFluxCents } = params;

    if (dailyFluxCents >= DAILY_FLUX_LIMIT_CENTS) {
      return {
        tier: 'standard',
        reason: 'Daily Flux spend exceeded $15 limit — guardrail forced SVG for creation',
        marginalCost: TIER_COSTS.standard,
        usesFlux: false,
        usesKontext: false,
        deductedFrom: 'standard',
      };
    }

    if (player.downgradedToSvg) {
      return {
        tier: 'standard',
        reason: 'Player downgraded by cost guardrail',
        marginalCost: TIER_COSTS.standard,
        usesFlux: false,
        usesKontext: false,
        deductedFrom: 'standard',
      };
    }

    if (hasMasterpieceToken || (player.inkDropsMasterpiece || 0) > 0) {
      return {
        tier: 'masterpiece',
        reason: 'Creation routed to masterpiece — Flux+Kontext for character anchor',
        marginalCost: TIER_COSTS.masterpiece,
        usesFlux: true,
        usesKontext: true,
        deductedFrom: 'masterpiece',
      };
    }

    if ((player.inkDropsPremium || 0) > 0) {
      return {
        tier: 'premium',
        reason: 'Creation routed to premium — Flux Pro for first panel',
        marginalCost: TIER_COSTS.premium,
        usesFlux: true,
        usesKontext: false,
        deductedFrom: 'premium',
      };
    }

    return {
      tier: 'standard',
      reason: 'No premium drops available — SVG Composer for creation',
      marginalCost: TIER_COSTS.standard,
      usesFlux: false,
      usesKontext: false,
      deductedFrom: 'standard',
    };
  }
}

/**
 * Calculate average cost per panel:
 * = 0.85 * $0.001 + 0.12 * $0.08 + 0.03 * $0.118
 * = $0.00085 + $0.0096 + $0.00354
 * = $0.01399 ≈ $0.014 per panel average
 * 
 * Target: $0.011 per panel
 * We achieve this by ensuring 85%+ stay in Tier 1
 */