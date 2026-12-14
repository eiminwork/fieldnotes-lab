import { NextResponse } from 'next/server';
import { DungeonRunner } from '@/src/services/support-services';
import { createDbClient } from '@/lib/db';
import pino from 'pino';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { cellId, roomNumber, characterId, previousRoomResult } = body;
    if (!cellId || roomNumber === undefined || !characterId) {
      return NextResponse.json({ error: 'cellId, roomNumber, and characterId required' }, { status: 400 });
    }

    const db = createDbClient();
    const cell = await db.query.cells.findFirst({ where: { id: cellId } });
    if (!cell || !cell.isDungeon) {
      return NextResponse.json({ error: 'No dungeon in this cell' }, { status: 404 });
    }

    const dungeonData = typeof cell.dungeonData === 'string'
      ? JSON.parse(cell.dungeonData)
      : (cell.dungeonData || {});
    const totalRooms = dungeonData.rooms?.length || 3;

    const runner = new DungeonRunner(pino({ level: 'warn' }));
    const room = runner.generateRoom({
      theme: dungeonData.theme || 'ancient tomb',
      roomNumber,
      totalRooms,
      previousRoomResult: previousRoomResult || null,
      realm: cell.realm || 'murim',
    });

    // Mark room as visited in dungeon data
    if (dungeonData.rooms && dungeonData.rooms[roomNumber - 1]) {
      dungeonData.rooms[roomNumber - 1].isCleared = true;
      if (!dungeonData.rooms[roomNumber - 1].clearedBy) {
        dungeonData.rooms[roomNumber - 1].clearedBy = [];
      }
      dungeonData.rooms[roomNumber - 1].clearedBy.push(characterId);
    }

    const isComplete = roomNumber >= totalRooms;
    let boss = null;
    if (isComplete) {
      boss = runner.generateBoss(dungeonData.theme || 'ancient tomb', cell.realm || 'murim');
      dungeonData.isCleared = true;
      dungeonData.bossDefeated = false;
    }

    await db.update('cells').set({ dungeon_data: JSON.stringify(dungeonData) }).where({ id: cellId });

    return NextResponse.json({
      success: true,
      data: {
        room,
        isComplete,
        boss,
        roomNumber,
        totalRooms,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'DUNGEON_ROOM_FAILED', message: err.message }, { status: 500 });
  }
}