import { NextResponse } from 'next/server';
import { v4 as uuid } from 'uuid';
import { createDbClient } from '@/lib/db';

export async function POST(request: Request) {
  const { founderCharacterId, name, doctrine, headquartersCellId } = await request.json();
  const db = createDbClient();
  const factionId = uuid();
  await db.insert('factions').values({
    id: factionId, name, doctrine, headquarters_cell_id: headquartersCellId, realm: 'murim',
    founded_by: founderCharacterId,
    territory_cell_ids: JSON.stringify([headquartersCellId]),
    members: JSON.stringify([{ characterId: founderCharacterId, rank: 'leader', joinedAt: new Date().toISOString(), contributions: 0, title: null }]),
    treasury: JSON.stringify({ worldEssence: 0, items: [] }), reputation: JSON.stringify({}), active_quests: JSON.stringify([]), history: JSON.stringify([]),
    created_at: new Date().toISOString(),
  });
  return NextResponse.json({ factionId, message: 'Faction founded. The world takes notice.' }, { status: 201 });
}
