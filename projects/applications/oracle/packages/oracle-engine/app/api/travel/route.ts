/**
 * POST /api/travel
 *
 * Travel to a cell. When a cell is first explored, the Oracle
 * (NarrativeDirector) generates unique content: name, description,
 * NPCs with backstories, landmarks, and resource nodes.
 * All content is persisted to the cells table.
 */
import { NextResponse } from "next/server";
import { v4 as uuid } from "uuid";
import pino from 'pino';
import { createDbClient } from "@/lib/db";
import { createSupabaseServerClient } from "@/lib/supabase";
import { OracleEngine } from "@/src/services/oracle-engine";
import { dbCellToClient, dbPanelToClient } from "@/lib/cell-helpers";
import type { TravelApiResponse, Panel, PlayerPresence, SpeechBubble } from "@/lib/types";
import { travelSchema } from "@/lib/validators";

const logger = pino({ name: 'Travel' });
const engine = new OracleEngine({ logger });

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = travelSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.errors[0]?.message || "Invalid input." }, { status: 400 });
    }
    const { cellX, cellY, playerId } = parsed.data;
    if (!playerId) {
      return NextResponse.json({ success: false, error: "Player ID is required." }, { status: 400 });
    }

    const db = createDbClient();

    // Determine player's realm from their active character
    let realm = 'murim';
    const character = await db.query.characters.findFirst({ where: { player_id: playerId } });
    if (character?.realm) {
      realm = character.realm;
    } else {
      const playerRecord = await db.query.players.findFirst({ where: { id: playerId } });
      if (playerRecord?.active_character_id) {
        const charById = await db.query.characters.findFirst({ where: { id: playerRecord.active_character_id } });
        if (charById?.realm) realm = charById.realm;
      }
    }

    const prefix = realm.charAt(0).toUpperCase();
    const cellId = `${prefix}-${cellX},${cellY}`;

    // Find existing cell or create new one with Oracle-generated content
    let cell: Record<string, any> | null = await db.query.cells.findFirst({ where: { id: cellId } });
    if (!cell) {
      const terrainRoll = Math.random();
      let terrain: string;
      if (terrainRoll < 0.08) {
        terrain = 'dungeon';
      } else if (terrainRoll < 0.4) {
        const types = ['plains', 'forest', 'mountain', 'urban', 'swamp', 'desert', 'coastal', 'volcanic'];
        terrain = types[Math.floor(Math.random() * types.length)];
      } else {
        const commonTerrains = ['plains', 'forest', 'plains', 'plains', 'mountain', 'forest'];
        terrain = commonTerrains[Math.floor(Math.random() * commonTerrains.length)];
      }

      // Use OracleEngine to generate cell content (handles naming, NPCs, features, resources)
      const cellData = await engine.generateCell(realm, terrain, cellX, cellY);

      cell = await db.query.cells.findFirst({ where: { id: cellId } });
      if (!cell) {
        return NextResponse.json({ success: false, error: "Failed to create cell." }, { status: 500 });
      }
    }

    // CRITICAL FIX: Update the character's current_cell_id so server knows where they are
    try {
      await db.update('characters').set({ 
        current_cell_id: cellId, 
        last_active_at: new Date().toISOString() 
      }).where({ player_id: playerId });
    } catch (err: any) {
      console.warn('[Travel] Failed to update character cell position:', err.message);
    }

    // Build panels list for the cell response
    const panelsData: any[] = (await db.query.panels.findMany({ where: { cell_id: cellId }, limit: 50 })) || [];
    const allPlayerIds: string[] = [...new Set(panelsData.map((p: any) => String(p.player_id || p.characterId || "")))].filter(Boolean);
    const playerNames: Record<string, string> = {};
    if (allPlayerIds.length > 0) {
      const players = await db.query.players.findMany({ where: { id: { inArray: allPlayerIds } } });
      if (Array.isArray(players)) {
        for (const p of players) {
          playerNames[p.id] = String(p.display_name || p.name || "Unknown");
        }
      }
    }

    const panels: Panel[] = (panelsData || []).map((p: any) => dbPanelToClient(p, playerNames));

    const playersData = await db.query.players.findMany({ where: { id: playerId } }); // Just this player for presence
    const playersInCell: PlayerPresence[] = [];

    return NextResponse.json({
      success: true,
      data: {
        cell: dbCellToClient(cell),
        panels, playersInCell,
      },
    });
  } catch (error: any) {
    console.error("[Travel] Error:", error);
    return NextResponse.json({ success: false, error: "The path could not be found." }, { status: 500 });
  }
}