/**
 * IdeaRoulette API — v2.0
 * 
 * GET /api/roulette?characterId=xxx&cellId=xxx&realm=xxx&seed=xxx
 * Returns 3 narratively-sound action suggestions based on canonical state.
 */

import { NextRequest, NextResponse } from 'next/server';
import { IdeaRoulette } from '@/src/services/roulette/idea-roulette';
import pino from 'pino';

const logger = pino({ name: 'IdeaRoulette API' });
const roulette = new IdeaRoulette(logger);

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const characterId = searchParams.get('characterId');
    const cellId = searchParams.get('cellId');
    const realm = searchParams.get('realm');
    const seed = parseInt(searchParams.get('seed') || '0', 10);

    if (!characterId || !cellId || !realm) {
      return NextResponse.json(
        { error: 'MISSING_PARAMS', message: 'characterId, cellId, and realm are required.' },
        { status: 400 }
      );
    }

    const result = await roulette.roll({
      characterId,
      cellId,
      realm,
      rollSeed: seed || Date.now(),
    });

    return NextResponse.json(result);
  } catch (err: any) {
    console.error('[IdeaRoulette]', err);
    return NextResponse.json(
      { error: 'ROLL_FAILED', message: err.message || 'Failed to roll suggestions.' },
      { status: 500 }
    );
  }
}