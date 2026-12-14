import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { createDbClient } from '@/lib/db';
import { SUBSCRIPTION_PLANS, TOP_UP_PACKS, FREE_TIER } from '@/lib/types/player';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { playerId, packId, subscriptionTier } = await request.json();

    if (!playerId) {
      return NextResponse.json(
        { error: 'MISSING_PLAYER_ID', message: 'Player ID is required.' },
        { status: 400 }
      );
    }

    const db = createDbClient();
    const player = await db.query.players.findFirst({ where: { id: playerId } });
    if (!player) {
      return NextResponse.json(
        { error: 'PLAYER_NOT_FOUND', message: 'Player not found.' },
        { status: 404 }
      );
    }

    // Determine what we're selling
    let lineItem: { price: string } | { price_data: { currency: string; product_data: { name: string; description: string }; unit_amount: number }; quantity: number };
    let successMetadata: Record<string, string>;

    // v2.0: Top-Up Packs (Standard, Premium, Masterpiece)
    if (packId) {
      const topUpPack = TOP_UP_PACKS.find((p) => p.id === packId);
      if (topUpPack) {
        lineItem = {
          price_data: {
            currency: 'usd',
            product_data: {
              name: topUpPack.name,
              description: `${topUpPack.description} — ${topUpPack.type} drops`,
            },
            unit_amount: topUpPack.price,
          },
          quantity: 1,
        };
        successMetadata = {
          type: 'top_up',
          playerId,
          packId,
          dropType: topUpPack.type,
          amount: String(topUpPack.amount),
        };
      } else {
        return NextResponse.json(
          { error: 'INVALID_PACK', message: 'Invalid top-up pack ID.' },
          { status: 400 }
        );
      }
    } else if (subscriptionTier && SUBSCRIPTION_PLANS[subscriptionTier]) {
      const plan = SUBSCRIPTION_PLANS[subscriptionTier];
      if (plan.price <= 0) {
        return NextResponse.json(
          { error: 'INVALID_PLAN', message: 'Cannot checkout for a free plan.' },
          { status: 400 }
        );
      }
      // Use price ID from env if available, fall back to inline price_data
      const priceId = process.env[`STRIPE_PRICE_${subscriptionTier.toUpperCase()}`];
      if (priceId) {
        lineItem = { price: priceId, quantity: 1 };
      } else {
        lineItem = {
          price_data: {
            currency: 'usd',
            product_data: {
              name: plan.name,
              description: `${plan.standardDropsPerMonth} SVG + ${plan.premiumDropsPerMonth} Premium + ${plan.masterpieceDropsPerMonth} Masterpiece drops/mo — ${plan.features.join(', ')}`,
            },
            unit_amount: plan.price,
          },
          quantity: 1,
        };
      }
      successMetadata = { type: 'subscription', playerId, tier: subscriptionTier };
    } else {
      return NextResponse.json(
        { error: 'INVALID_PRODUCT', message: 'Provide a valid packId (top-up) or subscriptionTier.' },
        { status: 400 }
      );
    }

    // Create or reuse Stripe customer
    let stripeCustomerId = player.stripe_customer_id;
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        email: player.email || undefined,
        metadata: { playerId: player.id },
      });
      stripeCustomerId = customer.id;
      await db.update('players').set({ stripe_customer_id: stripeCustomerId }).where({ id: player.id });
    }

    const session = await stripe.checkout.sessions.create({
      customer: stripeCustomerId,
      mode: subscriptionTier && SUBSCRIPTION_PLANS[subscriptionTier] ? 'subscription' : 'payment',
      line_items: [lineItem],
      ...(subscriptionTier && SUBSCRIPTION_PLANS[subscriptionTier] ? {
        subscription_data: {
          metadata: { playerId, tier: subscriptionTier },
        },
      } : {}),
      metadata: successMetadata,
      success_url: `${request.headers.get('origin') || 'http://localhost:3000'}/game?checkout=success`,
      cancel_url: `${request.headers.get('origin') || 'http://localhost:3000'}/economy?checkout=canceled`,
    });

    return NextResponse.json({ sessionId: session.id, url: session.url });
  } catch (err: any) {
    console.error('[Stripe Checkout]', err);
    return NextResponse.json(
      { error: 'CHECKOUT_FAILED', message: err.message || 'Failed to create checkout session.' },
      { status: 500 }
    );
  }
}