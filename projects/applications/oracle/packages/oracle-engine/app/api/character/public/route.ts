import { NextResponse } from 'next/server';
import { createDbClient } from '@/lib/db';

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

    const achievements = typeof character.achievements === 'string'
      ? JSON.parse(character.achievements)
      : (character.achievements || []);

    const titles = typeof character.titles === 'string'
      ? JSON.parse(character.titles)
      : (character.titles || []);

    return NextResponse.json({
      success: true,
      data: {
        id: character.id,
        name: character.name,
        realm: character.realm,
        speciesName: character.speciesName,
        speciesDescription: character.speciesDescription,
        speciesRarity: character.speciesRarity,
        species: {
          name: character.speciesName,
          description: character.speciesDescription,
          rarity: character.speciesRarity,
          innateTraits: typeof character.innateTraits === 'string'
            ? JSON.parse(character.innateTraits)
            : (character.innateTraits || []),
        },
        appearances: {
          baseDescription: character.appearanceDescription,
          currentOutfit: typeof character.currentOutfit === 'string'
            ? JSON.parse(character.currentOutfit)
            : (character.currentOutfit || {}),
        },
        achievements,
        titles,
        globalRenown: character.globalRenown || 'unknown',
        storySummary: character.storySummary?.substring(0, 300) || '',
        isAlive: character.isAlive,
        isSecluded: character.isSecluded,
        age: character.age,
        reputationFactions: typeof character.reputationFactions === 'string'
          ? JSON.parse(character.reputationFactions)
          : (character.reputationFactions || {}),
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'FAILED', message: err.message }, { status: 500 });
  }
}