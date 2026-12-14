import { NextResponse } from 'next/server';
import { createDbClient } from '@/lib/db';
import { OracleEventSeeder } from '@/src/services/support-services';
import pino from 'pino';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // Allow up to 60 seconds for this operation

const logger = pino({ name: 'seed-events-api' });

/**
 * POST /api/world/seed-events
 *
 * Triggers the OracleEventSeeder to scan the world and generate new events.
 * Can be called:
 *   - By a cron job (e.g. via Vercel Cron, pg_cron, or an external scheduler)
 *   - Manually by an admin or seeded player action
 *
 * Body (optional):
 *   { cellId?: string }  — seed events for a specific cell, otherwise scans all cells
 */
export async function POST(request: Request) {
  try {
    let targetCellId: string | null = null;
    try {
      const body = await request.json();
      targetCellId = body.cellId || null;
    } catch {
      // No body provided — scan all cells
    }

    const db = createDbClient();
    const seeder = new OracleEventSeeder(logger);

    // Get game time from world_state
    const worldState = await db.query.world_state.findFirst();
    const gameTime = {
      season: worldState?.season || 'spring',
      moonPhase: worldState?.moon_phase || 'new_moon',
      currentDay: worldState?.game_day || 1,
    };

    // Get active factions
    const factions = await db.query.factions.findMany();
    const activeFactions = factions.map((f: any) => ({ id: f.id, name: f.name }));

    // Determine cells to scan
    let cellsToProcess: any[];
    if (targetCellId) {
      const cell = await db.query.cells.findFirst({ where: { id: targetCellId } });
      cellsToProcess = cell ? [cell] : [];
    } else {
      cellsToProcess = await db.query.cells.findMany({ limit: 50 });
    }

    const allSeededEvents: any[] = [];
    const activeCharacterIds: string[] = [];

    for (const cell of cellsToProcess) {
      // Get active characters in this cell
      const chars = await db.query.characters.findMany({
        where: { currentCellId: cell.id, isAlive: true },
      });
      const charIds = chars.map((c: any) => c.id);
      activeCharacterIds.push(...charIds);

      const seededEvents = await seeder.seedEvents({
        cell: {
          id: cell.id,
          realm: cell.realm,
          name: cell.name,
          description: cell.description,
          worldTension: cell.worldTension || 0,
          features: typeof cell.features === 'string' ? JSON.parse(cell.features) : (cell.features || []),
          npcs: typeof cell.npcs === 'string' ? JSON.parse(cell.npcs) : (cell.npcs || []),
        },
        activeCharacters: charIds,
        activeFactions,
        gameTime,
      });

      // Persist seeded events to the database
      for (const event of seededEvents) {
        await db.insert('events').values({
          id: event.id,
          tier: event.tier,
          title: event.title,
          description: event.description,
          realm: event.realm,
          affectedCellIds: JSON.stringify(event.affectedCellIds),
          affectedFactionIds: JSON.stringify(event.affectedFactionIds),
          status: 'pending',
          seedNarrative: event.seedNarrative,
          votingOptions: event.votingOptions.length > 0 ? JSON.stringify(event.votingOptions) : null,
          votes: JSON.stringify({}),
          winningOptionId: null,
          resolutionPanelId: null,
          rewards: JSON.stringify(event.rewards),
          createdBy: 'oracle',
          createdAt: event.createdAt,
          expiresAt: event.expiresAt,
          resolvedAt: null,
        });
        allSeededEvents.push(event);
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        cellsScanned: cellsToProcess.length,
        eventsSeeded: allSeededEvents.length,
        events: allSeededEvents.map((e) => ({
          id: e.id,
          tier: e.tier,
          title: e.title,
          realm: e.realm,
        })),
      },
    });
  } catch (err: any) {
    logger.error({ err }, 'Event seeding failed');
    return NextResponse.json(
      { success: false, error: { code: 'SEED_FAILED', message: err.message || 'Event seeding failed' } },
      { status: 500 }
    );
  }
}

/**
 * GET /api/world/seed-events
 *
 * Reports on the event seeder: how many events are currently pending
 */
export async function GET() {
  try {
    const db = createDbClient();
    const pendingEvents = await db.query.events.findMany({
      where: { status: 'pending' },
    });

    return NextResponse.json({
      success: true,
      data: {
        pendingCount: (pendingEvents || []).length,
        pendingEvents: (pendingEvents || []).map((e: any) => ({
          id: e.id,
          tier: e.tier,
          title: e.title,
          realm: e.realm,
          createdAt: e.createdAt,
          expiresAt: e.expiresAt,
        })),
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'FETCH_FAILED', message: err.message } },
      { status: 500 }
    );
  }
}