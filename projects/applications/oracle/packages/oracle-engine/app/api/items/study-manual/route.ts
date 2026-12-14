import { NextResponse } from 'next/server';
import { createDbClient } from '@/lib/db';

export const dynamic = 'force-dynamic';

/**
 * GET /api/items/study-manual?characterId=xxx&manualId=yyy
 * Fetches current progress for a manual study.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const characterId = searchParams.get('characterId');
  const manualId = searchParams.get('manualId');

  if (!characterId || !manualId) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'characterId and manualId are required.' }, { status: 400 });
  }

  const db = createDbClient();
  const progress = await db.query.manual_progress.findFirst({
    where: { character_id: characterId, manual_id: manualId },
  });

  return NextResponse.json({ progress: progress || null });
}

/**
 * POST /api/items/study-manual
 * Processes a study action against a manual item.
 */
export async function POST(request: Request) {
  const { characterId, itemId, actionText } = await request.json();
  if (!characterId || !itemId) return NextResponse.json({ error: 'INVALID_INPUT', message: 'characterId and itemId are required.' }, { status: 400 });

  const db = createDbClient();
  const item = await db.query.items.findFirst({ where: { id: itemId, category: 'manual' } });
  if (!item) return NextResponse.json({ error: 'ITEM_NOT_FOUND', message: 'Manual not found.' }, { status: 404 });

  const character = await db.query.characters.findFirst({ where: { id: characterId } });
  if (!character) return NextResponse.json({ error: 'CHARACTER_NOT_FOUND', message: 'Character not found.' }, { status: 404 });

  const studyVerbs = /study|practice|meditate|train|learn|comprehend|focus/i;
  const matchesStudy = studyVerbs.test(actionText || '');
  const success = matchesStudy ? Math.random() < 0.8 : Math.random() < 0.3;

  // Track progress in manual_progress table — use snake_case column names
  let progress = await db.query.manual_progress.findFirst({
    where: { character_id: characterId, manual_id: itemId },
  });

  if (success) {
    if (progress) {
      const newCompleted = Math.min((progress as any).completed_steps + 1, (progress as any).total_steps);
      await db.update('manual_progress').set({
        completed_steps: newCompleted,
        last_studied_at: new Date().toISOString(),
      }).where({ id: progress.id });
    } else {
      await db.insert('manual_progress').values({
        manual_id: itemId,
        manual_name: item.name,
        character_id: characterId,
        total_steps: 5,
        completed_steps: 1,
        step_descriptions: JSON.stringify([
          { order: 1, instruction: 'Opening the scroll', isComplete: true },
          { order: 2, instruction: 'Reading the first passage', isComplete: false },
          { order: 3, instruction: 'Meditating on the meaning', isComplete: false },
          { order: 4, instruction: 'Practicing the technique', isComplete: false },
          { order: 5, instruction: 'Mastering the essence', isComplete: false },
        ]),
        master_vision: `Mastery of ${item.name} awaits...`,
        started_at: new Date().toISOString(),
        last_studied_at: new Date().toISOString(),
      });
    }
  }

  return NextResponse.json({
    success,
    narrativeText: success
      ? `${character.name} studies the manual "${item.name}" and gains insight.`
      : `${character.name} struggles to grasp the teachings of "${item.name}".`,
    techniqueUnlocked: success ? `Insight from ${item.name}` : null,
    message: success ? 'Understanding blooms.' : 'The ink swirls, unread.',
  });
}