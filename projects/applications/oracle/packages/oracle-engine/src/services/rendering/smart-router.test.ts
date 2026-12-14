import { describe, it, expect, beforeEach } from 'vitest';
import { SmartRouter, TIER_COSTS, DAILY_FLUX_LIMIT_CENTS, SESSION_FLUX_CAP, FLUX_FATIGUE_THRESHOLD } from '../rendering/smart-router';

function mockLogger() {
  return { info: () => {}, warn: () => {}, error: () => {}, debug: () => {}, child: () => mockLogger() } as any;
}

function makePlayer(overrides?: Record<string, any>) {
  return {
    id: 'test-player-1',
    inkDropsStandard: 100,
    inkDropsPremium: 10,
    inkDropsMasterpiece: 2,
    downgradedToSvg: false,
    downgradedUntil: null,
    ...overrides,
  } as any;
}

describe('SmartRouter', () => {
  let router: SmartRouter;

  beforeEach(() => {
    router = new SmartRouter(mockLogger());
  });

  it('routes to standard when daily flux exceeds limit', () => {
    const result = router.route({
      player: makePlayer(),
      significance: 'major',
      canonicalStateChanged: false,
      hasMasterpieceToken: false,
      dailyFluxCents: DAILY_FLUX_LIMIT_CENTS,
    });
    expect(result.tier).toBe('standard');
    expect(result.usesFlux).toBe(false);
  });

  it('routes to standard when session flux cap is reached', () => {
    const result = router.route({
      player: makePlayer(),
      significance: 'major',
      canonicalStateChanged: false,
      hasMasterpieceToken: false,
      dailyFluxCents: 0,
      fluxPanelsThisSession: SESSION_FLUX_CAP,
    });
    expect(result.tier).toBe('standard');
    expect(result.usesFlux).toBe(false);
  });

  it('routes to standard when player is downgraded', () => {
    const result = router.route({
      player: makePlayer({ downgradedToSvg: true }),
      significance: 'major',
      canonicalStateChanged: false,
      hasMasterpieceToken: false,
      dailyFluxCents: 0,
    });
    expect(result.tier).toBe('standard');
  });

  it('routes to masterpiece on canonical state change with drops', () => {
    const result = router.route({
      player: makePlayer({ inkDropsMasterpiece: 1 }),
      significance: 'major',
      canonicalStateChanged: true,
      hasMasterpieceToken: false,
      dailyFluxCents: 0,
    });
    expect(result.tier).toBe('masterpiece');
    expect(result.usesKontext).toBe(true);
  });

  it('forces premium when player has premium drops and forcedTier is set', () => {
    const result = router.route({
      player: makePlayer({ inkDropsPremium: 5 }),
      significance: 'minor',
      canonicalStateChanged: false,
      forcedTier: 'premium',
      hasMasterpieceToken: false,
      dailyFluxCents: 0,
    });
    expect(result.tier).toBe('premium');
  });

  it('routes to standard when no premium drops available', () => {
    const result = router.route({
      player: makePlayer({ inkDropsPremium: 0 }),
      significance: 'major',
      canonicalStateChanged: false,
      hasMasterpieceToken: false,
      dailyFluxCents: 0,
    });
    expect(result.tier).toBe('standard');
  });

  it('flux fatigue increases premium probability above threshold', () => {
    const premiumCounts = { standard: 0, premium: 0, masterpiece: 0 };
    // Run 1000 iterations with flux fatigue to see if premium rate increases
    for (let i = 0; i < 1000; i++) {
      const result = router.route({
        player: makePlayer({ inkDropsPremium: 100, inkDropsMasterpiece: 10 }),
        significance: 'minor',
        canonicalStateChanged: false,
        hasMasterpieceToken: true,
        dailyFluxCents: 0,
        fluxPanelsThisSession: FLUX_FATIGUE_THRESHOLD + 5,
      });
      premiumCounts[result.tier]++;
    }
    // With fatigue, premium should be >15% of non-masterpiece rolls
    const premiumRate = premiumCounts.premium / (premiumCounts.premium + premiumCounts.standard);
    expect(premiumRate).toBeGreaterThan(0.15);
  });

  it('average marginal cost matches expected value', () => {
    const avgCost = SmartRouter.getAverageMarginalCost();
    const expected = (0.85 * TIER_COSTS.standard) + (0.12 * TIER_COSTS.premium) + (0.03 * TIER_COSTS.masterpiece);
    expect(avgCost).toBeCloseTo(expected, 6);
  });

  it('marginal cost for each tier is correct', () => {
    expect(SmartRouter.getMarginalCost('standard')).toBe(TIER_COSTS.standard);
    expect(SmartRouter.getMarginalCost('premium')).toBe(TIER_COSTS.premium);
    expect(SmartRouter.getMarginalCost('masterpiece')).toBe(TIER_COSTS.masterpiece);
  });
});