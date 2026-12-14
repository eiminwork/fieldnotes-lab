import { NextResponse } from 'next/server';
import { v4 as uuid } from 'uuid';
import { createDbClient } from '@/lib/db';
import { SeclusionHandler } from '@/src/services/support-services';
import pino from 'pino';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { characterId, intention, isBreakthroughAttempt } = body;
    if (!characterId) {
      return NextResponse.json({ error: 'characterId is required' }, { status: 400 });
    }

    const db = createDbClient();
    const character = await db.query.characters.findFirst({ where: { id: characterId } });
    if (!character) {
      return NextResponse.json({ error: 'Character not found' }, { status: 404 });
    }
    // FIX: Map DB snake_case to camelCase
    const c = {
      id: character.id,
      playerId: character.player_id,
      name: character.name,
      realm: character.realm,
      speciesName: character.species_name,
      isAlive: character.is_alive,
      isSecluded: character.is_secluded,
      isBreakthroughAttempt: character.is_breakthrough_attempt,
      secludedSince: character.secluded_since,
      seclusionIntention: character.seclusion_intention,
      capabilityBundle: character.capability_bundle,
      seasonMarks: character.season_marks,
      age: character.age,
      lifespan: character.lifespan,
    };
    
    if (!c.isAlive) {
      return NextResponse.json({ error: 'Cannot seclude — character is dead.' }, { status: 400 });
    }

    const handler = new SeclusionHandler(pino({ level: 'warn' }));

    if (c.isSecluded) {
      // Return from seclusion
      const now = new Date();
      const secludedSince = c.secludedSince ? new Date(c.secludedSince) : now;
      const timeAwayMs = now.getTime() - secludedSince.getTime();
      const hoursAway = Math.floor(timeAwayMs / (1000 * 60 * 60));
      const timeAway = hoursAway < 1 ? 'less than an hour' : hoursAway < 24 ? `${hoursAway} hours` : `${Math.floor(hoursAway / 24)} days`;

      const result = handler.generateMontage({
        characterName: c.name,
        realm: c.realm,
        timeAway,
        wasBreakthroughAttempt: c.isBreakthroughAttempt || false,
        intention: c.seclusionIntention,
      });

      // Update character
      const existingBundle = typeof c.capabilityBundle === 'string'
        ? JSON.parse(c.capabilityBundle)
        : (c.capabilityBundle || {});
      
      for (const cap of result.newCapabilities) {
        if (!existingBundle.personalArts) existingBundle.personalArts = [];
        existingBundle.personalArts.push({
          id: uuid(),
          name: cap,
          description: `Gained through seclusion: ${cap}`,
          inkCost: 1,
          cooldownRemaining: 0,
        });
      }

      const existingSeasonMarks = typeof c.seasonMarks === 'string'
        ? JSON.parse(c.seasonMarks)
        : (c.seasonMarks || []);
      if (result.seasonMarkAdded) {
        existingSeasonMarks.push({
          reason: 'Breakthrough attempt in seclusion',
          age: c.age + 1,
          timestamp: new Date().toISOString(),
        });
      }

      await db.update('characters').set({
        is_secluded: false,
        secluded_since: null,
        is_breakthrough_attempt: false,
        seclusion_intention: null,
        capability_bundle: JSON.stringify(existingBundle),
        season_marks: JSON.stringify(existingSeasonMarks),
        age: c.age + (result.seasonMarkAdded ? 1 : 0),
      }).where({ id: characterId });

      return NextResponse.json({
        success: true,
        data: {
          type: 'return_from_seclusion',
          result,
          newCapabilities: result.newCapabilities,
          seasonMarkAdded: result.seasonMarkAdded,
          timeAway,
        },
      });
    } else {
      // Enter seclusion
      const sealPanel = handler.generateSealPanel(c.name, c.realm, intention || null);

      await db.update('characters').set({
        is_secluded: true,
        secluded_since: new Date().toISOString(),
        seclusion_intention: intention || null,
        is_breakthrough_attempt: isBreakthroughAttempt || false,
      }).where({ id: characterId });

      return NextResponse.json({
        success: true,
        data: {
          type: 'enter_seclusion',
          sealPanel,
          intention: intention || null,
          isBreakthroughAttempt: isBreakthroughAttempt || false,
        },
      }, { status: 201 });
    }
  } catch (err: any) {
    return NextResponse.json({ error: 'FAILED', message: err.message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const characterId = searchParams.get('characterId');
    if (!characterId) {
      return NextResponse.json({ error: 'characterId is required' }, { status: 400 });
    }

    const db = createDbClient();
    const character = await db.query.characters.findFirst({ where: { id: characterId } });
    if (!character) {
      return NextResponse.json({ error: 'Character not found' }, { status: 404 });
    }

    const handler = new SeclusionHandler(pino({ level: 'warn' }));
    const soulProjection = character.isSecluded
      ? handler.generateSoulProjection(character.name, character.realm)
      : null;

    return NextResponse.json({
      success: true,
      data: {
        isSecluded: character.isSecluded,
        secludedSince: character.secludedSince,
        seclusionIntention: character.seclusionIntention,
        isBreakthroughAttempt: character.isBreakthroughAttempt,
        soulProjection,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'FAILED', message: err.message }, { status: 500 });
  }
}