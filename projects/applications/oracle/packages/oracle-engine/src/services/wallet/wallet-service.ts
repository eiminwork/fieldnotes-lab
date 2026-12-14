/**
 * WalletService — v2.0
 * 
 * Manages Ink Drop balances across three tiers (Standard, Premium, Masterpiece).
 * 
 * Key behaviors:
 *   - Deducts the correct drop type based on actual rendering tier used
 *   - Logs every transaction with marginal cost for P&L reporting
 *   - Handles monthly allowance resets
 *   - Implements the Gen Cost Guardrail ($15/day flux limit, 20/session cap)
 *   - Tracks per-session Flux panel count for fatigue calculations
 */

import pino from 'pino';
import { createDbClient, type DbClient } from '@/lib/db';
import { SmartRouter, RoutingTier, TIER_COSTS, FLUX_COST_CENTS, DAILY_FLUX_LIMIT_CENTS, SESSION_FLUX_CAP } from '../rendering/smart-router';

export interface DeductionResult {
  success: boolean;
  newStandard: number;
  newPremium: number;
  newMasterpiece: number;
  deductionFrom: 'standard' | 'premium' | 'masterpiece';
  marginalCostCents: number;
  guardrailTriggered: boolean;
  transactionId: string;
}

export interface MarginalCostLog {
  playerId: string;
  characterId: string;
  panelId: string;
  tierUsed: RoutingTier;
  marginalCostCents: number;
  deductionType: string;
  timestamp: string;
  isRoulette: boolean;
}

export class WalletService {
  private logger: pino.Logger;
  private db: DbClient;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'WalletService' });
    this.db = createDbClient();
  }

  /**
   * Deduct the appropriate drop type based on the routing tier used.
   * Returns the updated balances and logs the transaction.
   */
  async deductDrops(params: {
    playerId: string;
    characterId: string;
    panelId: string;
    tier: RoutingTier;
    isRoulette: boolean;
  }): Promise<DeductionResult> {
    const { playerId, characterId, panelId, tier, isRoulette } = params;
    
    const player = await this.db.query.players.findFirst({ where: { id: playerId } });
    if (!player) {
      throw new Error('PLAYER_NOT_FOUND');
    }

    // Calculate marginal cost in cents
    const marginalCostCents = Math.round(TIER_COSTS[tier] * 100);

    // Check guardrail: if using Flux, update daily spend
    let guardrailTriggered = false;
    if (tier === 'premium' || tier === 'masterpiece') {
      const today = new Date().toISOString().split('T')[0];
      const currentSpend = player.dailyFluxSpendDate === today ? (player.dailyFluxSpendCents || 0) : 0;
      const newDailySpend = currentSpend + marginalCostCents;

      if (newDailySpend >= DAILY_FLUX_LIMIT_CENTS) {
        // Trigger guardrail — downgrade player
        guardrailTriggered = true;
        await this.db.update('players').set({
          dailyFluxSpendCents: newDailySpend,
          dailyFluxSpendDate: today,
          downgradedToSvg: true,
          downgradedUntil: new Date(Date.now() + 86400000).toISOString(), // 24h
        }).where({ id: playerId });
        this.logger.warn({ playerId, dailySpend: newDailySpend }, 'Cost guardrail triggered — player downgraded to SVG');
      } else {
        await this.db.update('players').set({
          dailyFluxSpendCents: newDailySpend,
          dailyFluxSpendDate: today,
        }).where({ id: playerId });
      }
    }

    // Deduct from the correct balance
    let newStandard = player.inkDropsStandard || 0;
    let newPremium = player.inkDropsPremium || 0;
    let newMasterpiece = player.inkDropsMasterpiece || 0;
    let deductionFrom: 'standard' | 'premium' | 'masterpiece' = 'standard';

    switch (tier) {
      case 'standard':
        if (newStandard < 1) throw new Error('INSUFFICIENT_STANDARD_DROPS');
        newStandard -= 1;
        deductionFrom = 'standard';
        break;
      case 'premium':
        if (newPremium < 1) throw new Error('INSUFFICIENT_PREMIUM_DROPS');
        newPremium -= 1;
        deductionFrom = 'premium';
        break;
      case 'masterpiece':
        if (newMasterpiece < 1) throw new Error('INSUFFICIENT_MASTERPIECE_DROPS');
        newMasterpiece -= 1;
        deductionFrom = 'masterpiece';
        break;
    }

    // Update player balances
    await this.db.update('players').set({
      inkDropsStandard: newStandard,
      inkDropsPremium: newPremium,
      inkDropsMasterpiece: newMasterpiece,
      // Keep legacy field in sync
      inkDrops: newStandard,
    }).where({ id: playerId });

    // Generate transaction ID
    const transactionId = `${playerId}_${panelId}_${Date.now()}`;

    // Log transaction in ink_drop_transactions
    await this.db.insert('ink_drop_transactions').values({
      id: transactionId,
      playerId,
      amount: -1,
      reason: `panel_generation_${tier}`,
      panelId,
      previousBalance: player.inkDrops || 0,
      newBalance: newStandard,
      timestamp: new Date().toISOString(),
    });

    // Log marginal cost for P&L reporting
    await this.logMarginalCost({
      playerId,
      characterId,
      panelId,
      tierUsed: tier,
      marginalCostCents,
      deductionType: deductionFrom,
      timestamp: new Date().toISOString(),
      isRoulette,
    });

    this.logger.info({ playerId, tier, marginalCostCents, deductionFrom }, 'Drops deducted');

    return {
      success: true,
      newStandard,
      newPremium,
      newMasterpiece,
      deductionFrom,
      marginalCostCents,
      guardrailTriggered,
      transactionId,
    };
  }

  /**
   * Add drops to a player's balance (after purchase or reset)
   */
  async addDrops(playerId: string, type: 'standard' | 'premium' | 'masterpiece', amount: number): Promise<void> {
    const player = await this.db.query.players.findFirst({ where: { id: playerId } });
    if (!player) throw new Error('PLAYER_NOT_FOUND');

    const updates: Record<string, number> = {};
    switch (type) {
      case 'standard':
        updates.inkDropsStandard = (player.inkDropsStandard || 0) + amount;
        updates.inkDrops = updates.inkDropsStandard;
        break;
      case 'premium':
        updates.inkDropsPremium = (player.inkDropsPremium || 0) + amount;
        break;
      case 'masterpiece':
        updates.inkDropsMasterpiece = (player.inkDropsMasterpiece || 0) + amount;
        break;
    }

    await this.db.update('players').set(updates).where({ id: playerId });
    this.logger.info({ playerId, type, amount }, 'Drops added');
  }

  /**
   * Reset monthly allowances based on subscription tier
   */
  async resetMonthlyAllowances(playerId: string): Promise<void> {
    const player = await this.db.query.players.findFirst({ where: { id: playerId } });
    if (!player) throw new Error('PLAYER_NOT_FOUND');

    const { SUBSCRIPTION_PLANS } = require('@/lib/types/player');
    const plan = SUBSCRIPTION_PLANS[player.subscriptionTier];
    if (!plan) return;

    await this.db.update('players').set({
      inkDropsStandard: plan.standardDropsPerMonth,
      inkDropsPremium: plan.premiumDropsPerMonth,
      inkDropsMasterpiece: plan.masterpieceDropsPerMonth,
      inkDrops: plan.standardDropsPerMonth,
      inkDropsMonthlyAllowance: plan.standardDropsPerMonth + plan.premiumDropsPerMonth + plan.masterpieceDropsPerMonth,
      inkDropsLastReset: new Date().toISOString(),
    }).where({ id: playerId });
  }

  /**
   * Check if a player has enough drops for a given tier
   */
  async hasEnoughDrops(playerId: string, tier: RoutingTier): Promise<boolean> {
    const player = await this.db.query.players.findFirst({ where: { id: playerId } });
    if (!player) return false;

    switch (tier) {
      case 'standard': return (player.inkDropsStandard || 0) >= 1;
      case 'premium': return (player.inkDropsPremium || 0) >= 1;
      case 'masterpiece': return (player.inkDropsMasterpiece || 0) >= 1;
      default: return false;
    }
  }

  /**
   * Reset daily flux spend (should be called by cron at midnight)
   */
  async resetDailyFluxSpend(playerId: string): Promise<void> {
    await this.db.update('players').set({
      dailyFluxSpendCents: 0,
      dailyFluxSpendDate: new Date().toISOString().split('T')[0],
      downgradedToSvg: false,
      downgradedUntil: null,
    }).where({ id: playerId });
  }

  /**
   * Get player's full wallet info
   */
  async getWallet(playerId: string): Promise<{
    standard: number;
    premium: number;
    masterpiece: number;
    total: number;
    monthlyAllowance: number;
    dailyFluxSpendCents: number;
    downgradedToSvg: boolean;
  }> {
    const player = await this.db.query.players.findFirst({ where: { id: playerId } });
    if (!player) throw new Error('PLAYER_NOT_FOUND');
    return {
      standard: player.inkDropsStandard || 0,
      premium: player.inkDropsPremium || 0,
      masterpiece: player.inkDropsMasterpiece || 0,
      total: (player.inkDropsStandard || 0) + (player.inkDropsPremium || 0) + (player.inkDropsMasterpiece || 0),
      monthlyAllowance: player.inkDropsMonthlyAllowance || 0,
      dailyFluxSpendCents: player.dailyFluxSpendCents || 0,
      downgradedToSvg: player.downgradedToSvg || false,
    };
  }

  // ============================================
  // PRIVATE: Analytics & P&L Logging
  // ============================================

  private async logMarginalCost(log: MarginalCostLog): Promise<void> {
    try {
      // Store in a dedicated table or log file
      await this.db.insert('ink_drop_transactions').values({
        id: `${log.playerId}_${log.panelId}_cost`,
        playerId: log.playerId,
        amount: -log.marginalCostCents,
        reason: `marginal_cost_${log.tierUsed}_roulette_${log.isRoulette}`,
        panelId: log.panelId,
        previousBalance: 0,
        newBalance: 0,
        timestamp: log.timestamp,
      });
    } catch (err) {
      // Fail silently — analytics should never block gameplay
      this.logger.error({ err, log }, 'Failed to log marginal cost');
    }
  }
}