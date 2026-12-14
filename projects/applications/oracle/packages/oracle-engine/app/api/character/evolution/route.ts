import { NextResponse } from 'next/server';
import { v4 as uuid } from 'uuid';
import { createDbClient } from '@/lib/db';
import { SpeciesEvolutionHandler } from '@/src/services/support-services';
import pino from 'pino';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { characterId, triggerEvent } = body;
    if (!characterId) {
      return NextResponse.json({ error: 'characterId is required' }, { status: 400 });
    }

    const db = createDbClient();
    const character = await db.query.characters.findFirst({ where: { id: characterId } });
    if (!character) {
      return NextResponse.json({ error: 'Character not found' }, { status: 404 });
    }
    // FIX: PostgreSQL returns snake_case keys — map to camelCase for JS consumption
    const c = {
      id: character.id,
      playerId: character.player_id,
      name: character.name,
      realm: character.realm,
      speciesName: character.species_name,
      speciesDescription: character.species_description,
      speciesRarity: character.species_rarity,
      innateTraits: character.innate_traits,
      appearanceDescription: character.appearance_description,
      capabilityBundle: character.capability_bundle,
      storySummary: character.story_summary,
      currentCellId: character.current_cell_id,
      inventory: character.inventory,
      equippedItems: character.equipped_items,
      keyEvents: character.key_events,
      achievements: character.achievements,
      age: character.age,
      lifespan: character.lifespan,
      isAlive: character.is_alive,
      isSecluded: character.is_secluded,
      worldTension: character.world_tension || 0,
    };
    
    if (!c.isAlive) {
      return NextResponse.json({ error: 'Dead characters cannot evolve' }, { status: 400 });
    }

    const handler = new SpeciesEvolutionHandler(pino({ level: 'warn' }));

    const achievements = typeof c.achievements === 'string'
      ? JSON.parse(c.achievements)
      : (c.achievements || []);
    const capabilityBundle = typeof c.capabilityBundle === 'string'
      ? JSON.parse(c.capabilityBundle)
      : (c.capabilityBundle || {});
    const allCapabilities = [
      ...(capabilityBundle.innateArts || []),
      ...(capabilityBundle.personalArts || []),
    ];

    const cell = c.currentCellId
      ? await db.query.cells.findFirst({ where: { id: c.currentCellId } })
      : null;

    const shouldEvolve = handler.shouldTriggerEvolution({
      age: c.age || 0,
      lifespan: c.lifespan || 80,
      achievementCount: achievements.length,
      capabilityCount: allCapabilities.length,
      hasArtifact: false,
      worldTension: cell?.world_tension || 0,
    });

    if (!shouldEvolve) {
      return NextResponse.json({
        success: true,
        data: {
          evolved: false,
          message: 'The conditions for evolution are not yet met. Continue your journey.',
        },
      });
    }

    const innateTraits = typeof c.innateTraits === 'string'
      ? JSON.parse(c.innateTraits)
      : (c.innateTraits || []);

    const evolution = handler.generateEvolution({
      currentSpeciesName: c.speciesName,
      currentSpeciesDescription: c.speciesDescription,
      currentTraits: innateTraits,
      realm: c.realm,
      triggerEvent: triggerEvent || 'accumulated experience',
      characterName: c.name,
    });

    // Update character — use snake_case column names for the DB
    await db.update('characters').set({
      species_name: evolution.newSpeciesName,
      species_description: evolution.newSpeciesDescription,
      innate_traits: JSON.stringify(evolution.newTraits),
      capability_bundle: JSON.stringify({
        ...capabilityBundle,
        innateArts: [
          ...(capabilityBundle.innateArts || []),
          { id: uuid(), name: evolution.newTraits[evolution.newTraits.length - 1], description: `Gained through metamorphosis`, inkCost: 1, cooldownRemaining: 0 },
        ],
      }),
    }).where({ id: characterId });

    // Archive old species info in key events
    const keyEvents = typeof c.keyEvents === 'string'
      ? JSON.parse(c.keyEvents)
      : (c.keyEvents || []);
    keyEvents.push({
      type: 'evolution',
      from: c.speciesName,
      to: evolution.newSpeciesName,
      triggeredBy: triggerEvent || 'mysterious circumstances',
      timestamp: new Date().toISOString(),
    });
    await db.update('characters').set({ key_events: JSON.stringify(keyEvents) }).where({ id: characterId });

    return NextResponse.json({
      success: true,
      data: {
        evolved: true,
        evolution,
        keyEvent: keyEvents[keyEvents.length - 1],
      },
    }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: 'EVOLUTION_FAILED', message: err.message }, { status: 500 });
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

    const handler = new SpeciesEvolutionHandler(pino({ level: 'warn' }));
    const achievements = typeof character.achievements === 'string'
      ? JSON.parse(character.achievements)
      : (character.achievements || []);
    const capabilityBundle = typeof character.capabilityBundle === 'string'
      ? JSON.parse(character.capabilityBundle)
      : (character.capabilityBundle || {});
    const allCapabilities = [
      ...(capabilityBundle.innateArts || []),
      ...(capabilityBundle.personalArts || []),
    ];

    const cell = character.currentCellId
      ? await db.query.cells.findFirst({ where: { id: character.currentCellId } })
      : null;

    const evolutionReadiness = {
      canEvolve: handler.shouldTriggerEvolution({
        age: character.age || 0,
        lifespan: character.lifespan || 80,
        achievementCount: achievements.length,
        capabilityCount: allCapabilities.length,
        hasArtifact: false,
        worldTension: cell?.worldTension || 0,
      }),
      currentSpecies: character.speciesName,
      achievementCount: achievements.length,
      capabilityCount: allCapabilities.length,
      age: character.age,
      lifespan: character.lifespan,
      worldTension: cell?.worldTension || 0,
    };

    return NextResponse.json({
      success: true,
      data: evolutionReadiness,
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'FAILED', message: err.message }, { status: 500 });
  }
}