/**
 * LegacyBeautification API — v2.0
 * 
 * After a character dies, players can pay to upgrade all SVG-composed panels
 * to full Flux AI panels, preserving their story in premium quality.
 * 
 * GET  /api/legacy/beautify?characterId=xxx  → Get quote (how much it costs)
 * POST /api/legacy/beautify                  → Execute beautification (charges wallet)
 */

import { NextRequest, NextResponse } from 'next/server';
import pino from 'pino';
import { LegacyBeautification } from '@/src/services/legacy-beautification';
import { VisualForge } from '@/src/services/visual-forge';

const logger = pino({ name: 'Legacy Beautification' });
const visualForge = new VisualForge(logger);
const beautification = new LegacyBeautification(logger, visualForge);

export const dynamic = 'force-dynamic';

/**
 * GET — Get a quote for beautifying a deceased character's panels
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const characterId = searchParams.get('characterId');

    if (!characterId) {
      return NextResponse.json(
        { error: 'MISSING_CHARACTER_ID', message: 'characterId is required.' },
        { status: 400 }
      );
    }

    const quote = await beautification.getQuote(characterId);
    if (!quote) {
      return NextResponse.json(
        { error: 'NO_QUOTE', message: 'Character not found, still alive, or has no panels.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      quote,
      costInfo: LegacyBeautification.getCostInfo(),
    });
  } catch (err: any) {
    console.error('[Legacy Beautification]', err);
    return NextResponse.json(
      { error: 'QUOTE_FAILED', message: err.message || 'Failed to generate quote.' },
      { status: 500 }
    );
  }
}

/**
 * POST — Execute beautification (charges the player and upgrades all SVG panels)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { characterId, playerId } = body;

    if (!characterId || !playerId) {
      return NextResponse.json(
        { error: 'MISSING_PARAMS', message: 'characterId and playerId are required.' },
        { status: 400 }
      );
    }

    const result = await beautification.beautify({ characterId, playerId });

    return NextResponse.json({
      success: true,
      ...result,
      message: `Beautification complete: ${result.result.upgraded} panels upgraded, ${result.result.failed} failed.`,
    });
  } catch (err: any) {
    console.error('[Legacy Beautification Execute]', err);
    const status = err.message?.includes('INSUFFICIENT') ? 402 :
                   err.message?.includes('DECEASED') ? 400 :
                   err.message?.includes('NOT_FOUND') ? 404 : 500;
    return NextResponse.json(
      { error: 'BEAUTIFY_FAILED', message: err.message || 'Failed to beautify panels.' },
      { status }
    );
  }
}