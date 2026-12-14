import { NextResponse } from 'next/server';
import { v4 as uuid } from 'uuid';
import { createDbClient } from '@/lib/db';
import { generateSessionToken, hashPassword, createSessionCookie } from '@/lib/auth';
import { authLimiter } from '@/lib/rate-limiter';

export async function POST(request: Request) {
  try {
    // Rate limiting
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const rateCheck = authLimiter.check(`register:${ip}`);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: 'RATE_LIMITED', message: 'Too many registration attempts. Please wait before trying again.' },
        { status: 429, headers: { 'Retry-After': String(rateCheck.retryAfter) } }
      );
    }

    const { email, password, displayName } = await request.json();
    if (!email || !password || !displayName) {
      return NextResponse.json({ error: 'INVALID_INPUT', message: 'Email, password, and display name are required.' }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: 'WEAK_PASSWORD', message: 'Password must be at least 8 characters.' }, { status: 400 });
    }
    // Sanitize email
    const sanitizedEmail = (email || '').toLowerCase().trim().replace(/[<>]/g, '');

    const db = createDbClient();
    const existing = await db.query.players.findFirst({ where: { email: sanitizedEmail } });
    if (existing) {
      return NextResponse.json({ error: 'EMAIL_TAKEN', message: "This email is already inscribed in the Oracle's records." }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const playerId = uuid();

    await db.insert('players').values({
      id: playerId,
      email: sanitizedEmail,
      password_hash: passwordHash,
      display_name: displayName.trim(),
      subscription_tier: 'free',
      subscription_status: 'active',
      trial_ends_at: null,
      ink_drops: 500,
      ink_drops_monthly_allowance: 500,
      ink_drops_bonus: 0,
      ink_drops_last_reset: new Date().toISOString(),
      character_slots: 1,
      is_spectator: false,
    });

    const token = generateSessionToken(playerId);
    await db.insert('sessions').values({
      player_id: playerId,
      token,
      active_character_id: null,
      expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    });

    const response = NextResponse.json({
      playerId, email: email.toLowerCase().trim(), displayName: displayName.trim(),
      subscriptionTier: 'free', subscriptionStatus: 'active',
      trialEndsAt: null,
      inkDrops: { current: 500, monthlyAllowance: 500, bonusDrops: 0, lastResetAt: new Date().toISOString() },
      characterSlots: 1, activeCharacterId: null, characterIds: [], isSpectator: false,
      createdAt: new Date().toISOString(), lastLoginAt: new Date().toISOString(),
      message: 'Your ink is fresh. Begin your story with 500 free ink drops.',
    }, { status: 201 });
    response.headers.set('Set-Cookie', createSessionCookie(token));
    return response;
  } catch (err: any) {
    console.error('Registration error:', err);
    return NextResponse.json({ error: 'REGISTRATION_FAILED', message: 'The Oracle could not inscribe your name.' }, { status: 500 });
  }
}