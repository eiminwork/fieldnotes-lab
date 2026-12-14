import { NextResponse } from 'next/server';
import { DungeonRunner } from '@/src/services/support-services';
import { createDbClient } from '@/lib/db';
import pino from 'pino';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { cellId, theme, characterId, isSealed, sealKey } = body;
    if (!cellId || !theme) {
      return NextResponse.json({ error: 'cellId and theme are required' }, { status: 400 });
    }

    const db = createDbClient();
    const cell = await db.query.cells.findFirst({ where: { id: cellId } });
    if (!cell) {
      return NextResponse.json({ error: 'Cell not found' }, { status: 404 });
    }

    const runner = new DungeonRunner(pino({ level: 'warn' }));
    const totalRooms = Math.floor(Math.random() * 3) + 3; // 3-5 rooms

    const dungeon = runner.initializeDungeon({
      theme,
      realm: cell.realm || 'murim',
      isSealed: isSealed || false,
      sealKey: sealKey || null,
      totalRooms,
    });

    // Mark cell as dungeon
    await db.update('cells').set({
      is_dungeon: true,
      dungeon_data: JSON.stringify(dungeon.dungeonData),
    }).where({ id: cellId });

    return NextResponse.json({
      success: true,
      data: {
        cellId,
        dungeon: dungeon.dungeonData,
        entrancePanel: dungeon.entrancePanel,
      },
    }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: 'DUNGEON_FAILED', message: err.message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const cellId = searchParams.get('cellId');
    if (!cellId) {
      return NextResponse.json({ error: 'cellId is required' }, { status: 400 });
    }

    const db = createDbClient();
    const cell = await db.query.cells.findFirst({ where: { id: cellId } });
    if (!cell || !cell.isDungeon) {
      return NextResponse.json({ error: 'No dungeon found in this cell' }, { status: 404 });
    }

    const dungeonData = typeof cell.dungeonData === 'string'
      ? JSON.parse(cell.dungeonData)
      : cell.dungeonData;

    return NextResponse.json({
      success: true,
      data: {
        cellId,
        isDungeon: true,
        dungeon: dungeonData,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'FAILED', message: err.message }, { status: 500 });
  }
}