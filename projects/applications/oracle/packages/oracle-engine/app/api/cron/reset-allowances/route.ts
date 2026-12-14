import { NextResponse } from 'next/server';
import { createDbClient } from '@/lib/db';
import { SUBSCRIPTION_PLANS } from '@/lib/types/player';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request: Request) {
  try {
    // Verify CRON secret
    const authHeader = request.headers.get('authorization');
    const expected = `Bearer ${process.env.CRON_SECRET}`;
    if (!authHeader || authHeader !== expected) {
      return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
    }

    const db = createDbClient();
    const oneMonthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    const players = await db.query.players.findMany({
      where: (table: any, { and, lt, ne }: any) =>
        and(
          lt(table.ink_drops_last_reset, oneMonthAgo),
          ne(table.subscription_tier, 'free'),
        ),
    });

    let resetCount = 0;
    for (const player of players) {
      const plan = SUBSCRIPTION_PLANS[player.subscription_tier];
      if (!plan) continue;

      await db.update('players').set({
        ink_drops_standard: plan.standardDropsPerMonth,
        ink_drops_premium: plan.premiumDropsPerMonth,
        ink_drops_masterpiece: plan.masterpieceDropsPerMonth,
        ink_drops: plan.standardDropsPerMonth,
        ink_drops_monthly_allowance: plan.standardDropsPerMonth + plan.premiumDropsPerMonth + plan.masterpieceDropsPerMonth,
        ink_drops_last_reset: new Date().toISOString(),
      }).where({ id: player.id });

      resetCount++;
    }

    return NextResponse.json({
      success: true,
      resetCount,
      message: `Reset monthly allowances for ${resetCount} players.`,
    });
  } catch (err: any) {
    console.error('[Cron] Reset allowances error:', err);
    return NextResponse.json({ error: 'RESET_FAILED', message: err.message }, { status: 500 });
  }
}