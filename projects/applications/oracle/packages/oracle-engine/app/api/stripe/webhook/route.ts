import { NextResponse } from 'next/server';
import { stripe, getStripeWebhookSecret } from '@/lib/stripe';
import { createDbClient } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const body = await request.text();
  const sig = request.headers.get('stripe-signature') || '';
  const webhookSecret = getStripeWebhookSecret();

  if (!webhookSecret) {
    console.warn('[Stripe Webhook] No webhook secret configured — skipping verification');
    return NextResponse.json({ received: true });
  }

  let event: any;
  try {
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
  } catch (err: any) {
    console.error('[Stripe Webhook] Signature verification failed:', err.message);
    return NextResponse.json({ error: 'INVALID_SIGNATURE' }, { status: 400 });
  }

  const db = createDbClient();

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const metadata = session.metadata || {};

        if (metadata.type === 'ink_drops' && metadata.playerId && metadata.amount) {
          const amount = parseInt(metadata.amount, 10);
          const player = await db.query.players.findFirst({ where: { id: metadata.playerId } });
          if (player) {
            // FIX: Use snake_case column names — PostgreSQL returns snake_case
            const currentDrops = player.ink_drops || 0;
            const currentBonus = player.ink_drops_bonus || 0;
            await db.update('players').set({
              ink_drops: currentDrops + amount,
              ink_drops_bonus: currentBonus + (metadata.packId?.includes('bonus') ? Math.floor(amount * 0.1) : 0),
            }).where({ id: metadata.playerId });

            console.log(`[Stripe] Delivered ${amount} ink drops to player ${metadata.playerId}`);
          }
        }

        if (metadata.type === 'subscription' && metadata.playerId && metadata.tier) {
          const player = await db.query.players.findFirst({ where: { id: metadata.playerId } });
          if (player) {
            await db.update('players').set({
              subscription_tier: metadata.tier,
              subscription_status: 'active',
            }).where({ id: metadata.playerId });

            console.log(`[Stripe] Upgraded player ${metadata.playerId} to ${metadata.tier}`);
          }
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object;
        const customerId = subscription.customer;
        const player = await db.query.players.findFirst({ where: { stripeCustomerId: customerId } });
        if (player) {
          const status = subscription.status === 'active' ? 'active'
            : subscription.status === 'past_due' ? 'past_due'
            : subscription.status === 'canceled' ? 'canceled'
            : 'frozen';
          await db.update('players').set({ subscription_status: status }).where({ id: player.id });
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object;
        const customerId = sub.customer;
        const player = await db.query.players.findFirst({ where: { stripeCustomerId: customerId } });
        if (player) {
          await db.update('players').set({
            subscription_tier: 'free',
            subscription_status: 'canceled',
          }).where({ id: player.id });
        }
        break;
      }
    }

    return NextResponse.json({ received: true });
  } catch (err: any) {
    console.error('[Stripe Webhook] Handler error:', err);
    return NextResponse.json({ error: 'WEBHOOK_HANDLER_ERROR', message: err.message }, { status: 500 });
  }
}