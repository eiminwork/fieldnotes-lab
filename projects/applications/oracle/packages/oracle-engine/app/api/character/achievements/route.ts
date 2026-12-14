import { NextResponse } from 'next/server';
import { createDbClient } from '@/lib/db';
import { AchievementDetector } from '@/src/services/support-services';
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

    const achievements = typeof character.achievements === 'string'
      ? JSON.parse(character.achievements)
      : (character.achievements || []);
    const titles = typeof character.titles === 'string'
      ? JSON.parse(character.titles)
      : (character.titles || []);

    // Also fetch from the player_achievements table
    const dbAchievements = await db.query.player_achievements.findMany({ where: { character_id: characterId } });

    return NextResponse.json({
      success: true,
      data: {
        character: character.name,
        achievements,
        titles,
        detailedAchievements: dbAchievements || [],
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'FAILED', message: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { characterId } = body;
    if (!characterId) {
      return NextResponse.json({ error: 'characterId is required' }, { status: 400 });
    }

    const db = createDbClient();
    const character = await db.query.characters.findFirst({ where: { id: characterId } });
    if (!character) {
      return NextResponse.json({ error: 'Character not found' }, { status: 404 });
    }

    const detector = new AchievementDetector(pino({ level: 'warn' }));
    const existingAchievements = typeof character.achievements === 'string'
      ? JSON.parse(character.achievements)
      : (character.achievements || []);

    const characterCtx = {
      id: character.id,
      name: character.name,
      achievements: existingAchievements,
      capabilities: typeof character.capabilityBundle === 'string'
        ? JSON.parse(character.capabilityBundle)
        : (character.capabilityBundle || {}),
      age: character.age || 0,
      currentCellId: character.currentCellId || '',
      realm: character.realm,
    };

    const cell = await db.query.cells.findFirst({ where: { id: character.currentCellId } });
    const context = {
      hasKilled: false,
      hasCrafted: false,
      hasCrossedRealm: false,
      hasEnteredDungeon: cell?.is_dungeon || false,
      cellIsDungeon: cell?.is_dungeon || false,
      isNearDeath: (character.age || 0) >= (character.lifespan || 80) * 0.8,
      isFirstAction: existingAchievements.length === 0,
    };

    const achievement = detector.detectAchievement({
      character: characterCtx,
      action: body.action || 'awakening',
      outcome: body.outcome || 'success',
      context,
    });

    if (achievement) {
      // Add to character record
      const updatedAchievements = [...existingAchievements, achievement.name];
      const updatedTitles = typeof character.titles === 'string'
        ? JSON.parse(character.titles)
        : (character.titles || []);
      if (!updatedTitles.includes(achievement.title.name)) {
        updatedTitles.push(achievement.title.name);
      }

      await db.update('characters').set({
        achievements: JSON.stringify(updatedAchievements),
        titles: JSON.stringify(updatedTitles),
      }).where({ id: characterId });

      // Insert into player_achievements table
      await db.insert('player_achievements').values({
        id: achievement.id,
        character_id: characterId,
        achievement_name: achievement.name,
        achievement_description: achievement.description,
        title_name: achievement.title.name,
        title_rarity: achievement.title.rarity,
        unlocked_at: new Date().toISOString(),
      });

      return NextResponse.json({
        success: true,
        data: { achievement, message: `Achievement unlocked: ${achievement.name}` },
      }, { status: 201 });
    }

    return NextResponse.json({
      success: true,
      data: { achievement: null, message: 'No new achievement triggered.' },
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'FAILED', message: err.message }, { status: 500 });
  }
}