import { NextResponse } from 'next/server';
import { createDbClient } from '@/lib/db';
import { getSessionFromCookies, verifySessionToken } from '@/lib/auth';
import { apiLimiter } from '@/lib/rate-limiter';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    // Rate limiting
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const rateCheck = apiLimiter.check(`me:${ip}`);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: 'RATE_LIMITED', message: 'Please slow down.' },
        { status: 429, headers: { 'Retry-After': String(rateCheck.retryAfter) } }
      );
    }

    // Read from httpOnly cookie first (Task 6), fallback to Authorization header
    let payload: { playerId: string; characterId: string | null } | null = await getSessionFromCookies();
    if (!payload) {
      const token = request.headers.get('authorization')?.replace('Bearer ', '');
      if (token) payload = verifySessionToken(token);
    }
    if (!payload) return NextResponse.json({ error: 'UNAUTHORIZED', message: 'No session token provided.' }, { status: 401 });

    const db = createDbClient();
    const player = await db.query.players.findFirst({ where: { id: payload.playerId } });
    if (!player) return NextResponse.json({ error: 'PLAYER_NOT_FOUND', message: 'Player record not found.' }, { status: 404 });

    // FIX: Actually fetch real character data instead of returning hardcoded empty arrays
    const characters = await db.query.characters.findMany({ where: { player_id: player.id } });
    const characterIds = (characters || []).map((c: any) => c.id);
    
    // If there's an active character, fetch its full panel data and story summary
    let activeCharacterData: any = null;
    if (player.active_character_id) {
      const activeChar = await db.query.characters.findFirst({ where: { id: player.active_character_id } });
      if (activeChar) {
        const panels = await db.query.panels.findMany({ where: { character_id: activeChar.id }, limit: 50 });
        const inventory = typeof activeChar.inventory === 'string' ? JSON.parse(activeChar.inventory) : (activeChar.inventory || { items: [], maxSlots: 20 });
        const equippedItems = typeof activeChar.equipped_items === 'string' ? JSON.parse(activeChar.equipped_items) : (activeChar.equipped_items || {});
        const capabilityBundle = typeof activeChar.capability_bundle === 'string' ? JSON.parse(activeChar.capability_bundle) : (activeChar.capability_bundle || {});
        activeCharacterData = {
          characterId: activeChar.id,
          characterName: activeChar.name,
          characterDescription: activeChar.appearance_description || '',
          speciesName: activeChar.species_name,
          speciesDescription: activeChar.species_description,
          speciesRarity: activeChar.species_rarity,
          currentCellId: activeChar.current_cell_id,
          storySummary: activeChar.story_summary || '',
          isAlive: activeChar.is_alive,
          innateTraits: typeof activeChar.innate_traits === 'string' ? JSON.parse(activeChar.innate_traits) : (activeChar.innate_traits || []),
          capabilityBundle,
          inventory,
          equippedItems,
          panels: (panels || []).map((p: any) => ({
            id: p.id, imageUrl: p.image_url, narrativeText: p.description,
            createdAt: p.timestamp || p.created_at, sequence: p.sequence,
            isConsistent: true,
          })),
          lastActiveAt: activeChar.last_active_at,
        };
      }
    }

    return NextResponse.json({
      playerId: player.id, email: player.email, displayName: player.display_name,
      subscriptionTier: player.subscription_tier, subscriptionStatus: player.subscription_status,
      trialEndsAt: player.trial_ends_at || null,
      inkDrops: { current: player.ink_drops, monthlyAllowance: player.ink_drops_monthly_allowance, bonusDrops: player.ink_drops_bonus, lastResetAt: player.ink_drops_last_reset || new Date().toISOString() },
      characterSlots: player.character_slots, activeCharacterId: player.active_character_id,
      characterIds: characterIds,
      activeCharacter: activeCharacterData,
      createdAt: player.created_at, lastLoginAt: player.last_login_at,
      isSpectator: player.is_spectator,
    });
  } catch (err) {
    console.error('Get me error:', err);
    return NextResponse.json({ error: 'SESSION_INVALID', message: 'Your session has faded.' }, { status: 500 });
  }
}
