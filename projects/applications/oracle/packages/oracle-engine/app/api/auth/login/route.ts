import { NextResponse } from 'next/server';
import { createDbClient } from '@/lib/db';
import { generateSessionToken, verifyPassword, createSessionCookie } from '@/lib/auth';
import { authLimiter } from '@/lib/rate-limiter';

export async function POST(request: Request) {
  try {
    // Rate limiting
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const rateCheck = authLimiter.check(`login:${ip}`);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: 'RATE_LIMITED', message: 'Too many login attempts. Please wait before trying again.' },
        { status: 429, headers: { 'Retry-After': String(rateCheck.retryAfter) } }
      );
    }

    const { email, password } = await request.json();
    if (!email || !password) {
      return NextResponse.json({ error: 'INVALID_INPUT', message: 'Email and password are required.' }, { status: 400 });
    }

    const db = createDbClient();
    const player = await db.query.players.findFirst({ where: { email: email.toLowerCase().trim() } });
    if (!player) return NextResponse.json({ error: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' }, { status: 401 });

    const valid = await verifyPassword(password, player.password_hash);
    if (!valid) return NextResponse.json({ error: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' }, { status: 401 });

    const token = generateSessionToken(player.id, player.active_character_id || undefined);
    await db.insert('sessions').values({
      player_id: player.id, token,
      active_character_id: player.active_character_id,
      expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    });

    await db.update('players').set({ last_login_at: new Date().toISOString() }).where({ id: player.id });

    const response = NextResponse.json({
      playerId: player.id, email: player.email, displayName: player.display_name,
      subscriptionTier: player.subscription_tier, subscriptionStatus: player.subscription_status,
      trialEndsAt: player.trial_ends_at || null,
      inkDrops: { current: player.ink_drops, monthlyAllowance: player.ink_drops_monthly_allowance, bonusDrops: player.ink_drops_bonus, lastResetAt: player.ink_drops_last_reset || new Date().toISOString() },
      characterSlots: player.character_slots, activeCharacterId: player.active_character_id,
      characterIds: [], isSpectator: player.is_spectator,
      createdAt: player.created_at, lastLoginAt: new Date().toISOString(),
      message: 'The Oracle recognizes you. Welcome back.',
    });
    response.headers.set('Set-Cookie', createSessionCookie(token));
    return response;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'LOGIN_FAILED', message: 'The Oracle cannot see you clearly.' }, { status: 500 });
  }
}