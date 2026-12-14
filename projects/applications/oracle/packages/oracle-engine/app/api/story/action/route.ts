/**
 * POST /api/story/action
 *
 * Resolves a player action using the OracleEngine orchestrator.
 * This produces real story content with Smart Routing, WalletService,
 * and VisualForge integration.
 */
import { NextResponse } from "next/server";
import { v4 as uuid } from "uuid";
import pino from 'pino';
import type { Panel, StoryActionApiResponse } from "@/lib/types";
import { createDbClient } from "@/lib/db";
import { OracleEngine } from "@/src/services/oracle-engine";
import { storyActionSchema } from "@/lib/validators";

const logger = pino({ name: 'story-action' });
const engine = new OracleEngine({ logger });

export async function POST(request: Request) {
  const startTime = Date.now();

  try {
    const body = await request.json();
    const parsed = storyActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.errors[0]?.message || "Invalid input." }, { status: 400 });
    }

    const { action, storySummary, characterAnchorImage, recentHistory, characterDescription, cellId, playerId, cellX, cellY, forcePremium, forceMasterpiece, isRoulette } = parsed.data;

    if (!action) {
      return NextResponse.json({ success: false, error: "What would you like to do, young cultivator?" }, { status: 400 });
    }

    const db = createDbClient();
    const character = await db.query.characters.findFirst({ where: { player_id: playerId } });
    if (!character) {
      return NextResponse.json({ success: false, error: "Character not found." }, { status: 404 });
    }
    if (!character.is_alive) {
      return NextResponse.json({ success: false, error: "Your character has passed from this world." }, { status: 400 });
    }

    const currentCellId = cellId || character.current_cell_id;

    const result = await engine.resolvePlayerAction({
      characterId: character.id,
      cellId: currentCellId,
      actionText: action,
      selectedCapabilityId: null,
      sessionToken: '',
      forcePremium: !!forcePremium,
      forceMasterpiece: !!forceMasterpiece,
      isRoulette: !!isRoulette,
    });

    const panel: Panel = {
      id: result.panel.id,
      imageUrl: result.panel.imageUrl,
      narrativeText: result.panel.description,
      speechBubbles: [],
      createdAt: result.panel.timestamp,
      sequence: result.panel.sequence,
      isConsistent: result.panel.tags?.includes('consistent'),
      playerId,
      playerName: character.name,
      playerAnchorImage: characterAnchorImage,
    };

    return NextResponse.json({
      success: true,
      data: {
        panel,
        panels: [panel],
        updatedStorySummary: result.characterChanges?.storyUpdate?.substring(0, 500) || storySummary,
        actionSuggestions: [],
        isConsistent: false,
      },
    }, { status: 200 });
  } catch (error: any) {
    logger.error({ err: error }, "[Story Action] Unhandled error");
    return NextResponse.json({ success: false, error: error.message || "The brush hesitates... The narrative could not be woven." }, { status: 500 });
  }
}