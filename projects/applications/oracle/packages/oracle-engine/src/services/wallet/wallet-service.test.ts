import { describe, it, expect, beforeEach, vi } from 'vitest';
import { WalletService } from '../wallet/wallet-service';

function mockLogger() {
  return { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn(), child: () => mockLogger() } as any;
}

function mockDb() {
  const players = new Map<string, any>();
  const transactions: any[] = [];

  return {
    query: {
      players: {
        findFirst: async ({ where }: any) => {
          return players.get(where?.id) || null;
        },
        findMany: async () => Array.from(players.values()),
      },
    },
    insert: () => ({
      values: async (data: any) => {
        transactions.push(data);
        return data;
      },
    }),
    update: () => ({
      set: (data: any) => ({
        where: async (condition: any) => {
          const player = players.get(condition?.id);
          if (player) {
            Object.assign(player, data);
          }
        },
      }),
    }),
    _players: players,
    _transactions: transactions,
  } as any;
}

describe('WalletService', () => {
  let walletService: WalletService;
  let db: ReturnType<typeof mockDb>;

  beforeEach(() => {
    db = mockDb();
    walletService = new WalletService(mockLogger());
    // Override internal db
    (walletService as any).db = db;
  });

  it('deducts standard drops correctly', async () => {
    db._players.set('p1', {
      id: 'p1',
      inkDropsStandard: 100,
      inkDropsPremium: 10,
      inkDropsMasterpiece: 2,
      inkDrops: 100,
      dailyFluxSpendCents: 0,
      dailyFluxSpendDate: null,
      downgradedToSvg: false,
    });

    const result = await walletService.deductDrops({
      playerId: 'p1',
      characterId: 'c1',
      panelId: 'panel-1',
      tier: 'standard',
      isRoulette: false,
    });

    expect(result.success).toBe(true);
    expect(result.newStandard).toBe(99);
    expect(result.deductionFrom).toBe('standard');
  });

  it('deducts premium drops correctly', async () => {
    db._players.set('p1', {
      id: 'p1',
      inkDropsStandard: 100,
      inkDropsPremium: 10,
      inkDropsMasterpiece: 2,
      inkDrops: 100,
      dailyFluxSpendCents: 0,
      dailyFluxSpendDate: null,
      downgradedToSvg: false,
    });

    const result = await walletService.deductDrops({
      playerId: 'p1',
      characterId: 'c1',
      panelId: 'panel-1',
      tier: 'premium',
      isRoulette: false,
    });

    expect(result.success).toBe(true);
    expect(result.newPremium).toBe(9);
    expect(result.deductionFrom).toBe('premium');
  });

  it('throws on insufficient premium drops', async () => {
    db._players.set('p1', {
      id: 'p1',
      inkDropsStandard: 100,
      inkDropsPremium: 0,
      inkDropsMasterpiece: 0,
      inkDrops: 100,
      dailyFluxSpendCents: 0,
      dailyFluxSpendDate: null,
      downgradedToSvg: false,
    });

    await expect(walletService.deductDrops({
      playerId: 'p1',
      characterId: 'c1',
      panelId: 'panel-1',
      tier: 'premium',
      isRoulette: false,
    })).rejects.toThrow('INSUFFICIENT_PREMIUM_DROPS');
  });

  it('adds drops correctly', async () => {
    db._players.set('p1', {
      id: 'p1',
      inkDropsStandard: 100,
      inkDropsPremium: 10,
      inkDropsMasterpiece: 2,
      inkDrops: 100,
      dailyFluxSpendCents: 0,
      dailyFluxSpendDate: null,
      downgradedToSvg: false,
    });

    await walletService.addDrops('p1', 'premium', 50);
    const player = db._players.get('p1');
    expect(player.inkDropsPremium).toBe(60);
  });

  it('checks if player has enough drops', async () => {
    db._players.set('p1', {
      id: 'p1',
      inkDropsStandard: 100,
      inkDropsPremium: 10,
      inkDropsMasterpiece: 2,
      inkDrops: 100,
    });

    expect(await walletService.hasEnoughDrops('p1', 'standard')).toBe(true);
    expect(await walletService.hasEnoughDrops('p1', 'premium')).toBe(true);
    expect(await walletService.hasEnoughDrops('p1', 'masterpiece')).toBe(true);
  });

  it('returns false for insufficient drops', async () => {
    db._players.set('p1', {
      id: 'p1',
      inkDropsStandard: 0,
      inkDropsPremium: 0,
      inkDropsMasterpiece: 0,
      inkDrops: 0,
    });

    expect(await walletService.hasEnoughDrops('p1', 'standard')).toBe(false);
    expect(await walletService.hasEnoughDrops('p1', 'premium')).toBe(false);
    expect(await walletService.hasEnoughDrops('p1', 'masterpiece')).toBe(false);
  });

  it('resets daily flux spend', async () => {
    db._players.set('p1', {
      id: 'p1',
      dailyFluxSpendCents: 1500,
      dailyFluxSpendDate: '2026-08-08',
      downgradedToSvg: true,
      downgradedUntil: '2026-08-09',
    });

    await walletService.resetDailyFluxSpend('p1');
    const player = db._players.get('p1');
    expect(player.dailyFluxSpendCents).toBe(0);
    expect(player.downgradedToSvg).toBe(false);
    expect(player.downgradedUntil).toBeNull();
  });

  it('returns wallet info', async () => {
    db._players.set('p1', {
      id: 'p1',
      inkDropsStandard: 100,
      inkDropsPremium: 10,
      inkDropsMasterpiece: 2,
      inkDrops: 100,
      inkDropsMonthlyAllowance: 500,
      dailyFluxSpendCents: 200,
      downgradedToSvg: false,
    });

    const wallet = await walletService.getWallet('p1');
    expect(wallet.standard).toBe(100);
    expect(wallet.premium).toBe(10);
    expect(wallet.masterpiece).toBe(2);
    expect(wallet.total).toBe(112);
    expect(wallet.monthlyAllowance).toBe(500);
    expect(wallet.dailyFluxSpendCents).toBe(200);
    expect(wallet.downgradedToSvg).toBe(false);
  });
});