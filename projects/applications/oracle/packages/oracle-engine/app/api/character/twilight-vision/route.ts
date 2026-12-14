import { NextResponse } from 'next/server';
import { createDbClient } from '@/lib/db';
import { SeasonMarkManager } from '@/src/services/support-services';
import { DeathLegacyHandler } from '@/src/services/death-legacy-handler';
import pino from 'pino';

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

    const manager = new SeasonMarkManager(pino({ level: 'warn' }));

    const age = character.age || 0;
    const lifespan = character.lifespan || 80;
    const remainingLife = Math.max(0, lifespan - age);
    const isTwilight = age >= lifespan;

    const twilightOptions = isTwilight
      ? manager.generateTwilightOptions(character.name, character.realm)
      : null;

    const seasonMarks = typeof character.seasonMarks === 'string'
      ? JSON.parse(character.seasonMarks)
      : (character.seasonMarks || []);

    return NextResponse.json({
      success: true,
      data: {
        character: character.name,
        realm: character.realm,
        age,
        lifespan,
        remainingLife,
        isTwilight,
        seasonMarks,
        twilightOptions,
        speciesName: character.speciesName,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'FAILED', message: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { characterId, chosenOption } = body;
    if (!characterId || !chosenOption) {
      return NextResponse.json({ error: 'characterId and chosenOption required' }, { status: 400 });
    }
    if (!['retire', 'final_quest', 'accept'].includes(chosenOption)) {
      return NextResponse.json({ error: 'chosenOption must be retire, final_quest, or accept' }, { status: 400 });
    }

    const db = createDbClient();
    const character = await db.query.characters.findFirst({ where: { id: characterId } });
    if (!character) {
      return NextResponse.json({ error: 'Character not found' }, { status: 404 });
    }

    const deathHandler = new DeathLegacyHandler(pino({ level: 'warn' }));
    const result = deathHandler.processTwilightChoice({
      character: {
        id: character.id,
        playerId: character.playerId,
        name: character.name,
        realm: character.realm,
        speciesName: character.speciesName || 'Unknown',
        currentCellId: character.currentCellId || '',
        titles: typeof character.titles === 'string' ? JSON.parse(character.titles) : (character.titles || []),
        achievements: typeof character.achievements === 'string' ? JSON.parse(character.achievements) : (character.achievements || []),
        inventory: typeof character.inventory === 'string' ? JSON.parse(character.inventory) : (character.inventory || { items: [], maxSlots: 20 }),
        equippedItems: typeof character.equippedItems === 'string' ? JSON.parse(character.equippedItems) : (character.equippedItems || {}),
        storySummary: character.storySummary || '',
        age: character.age || 0,
        lifespan: character.lifespan || 80,
      },
      chosenOption,
    });

    if (result.deathImminent) {
      await db.update('characters').set({ isAlive: false }).where({ id: characterId });
    }
    if (result.extendedLife) {
      await db.update('characters').set({ lifespan: (character.lifespan || 80) + result.lifespanExtension }).where({ id: characterId });
    }

    return NextResponse.json({
      success: true,
      data: {
        chosenOption,
        deathImminent: result.deathImminent,
        extendedLife: result.extendedLife,
        lifespanExtension: result.lifespanExtension,
        fateDescription: result.fateDescription,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'FAILED', message: err.message }, { status: 500 });
  }
}