import { NextResponse } from 'next/server';
import { INK_DROP_PACKS, COSMETIC_ITEMS, SUBSCRIPTION_PLANS } from '@/lib/types/player';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    packs: INK_DROP_PACKS,
    cosmetics: COSMETIC_ITEMS,
    subscriptionPlans: Object.values(SUBSCRIPTION_PLANS).filter((p: any) => p.price > 0),
    pricing: {
      entry: 999,           // $9.99 in USD cents
      additionalSlot: 499,  // $4.99 in USD cents
      currency: 'USD',
      description: 'One subscription, all features. Only additional character slots cost extra.',
    },
  });
}
