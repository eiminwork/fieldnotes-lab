import { NextResponse } from 'next/server';
import { v4 as uuid } from 'uuid';
import { createDbClient } from '@/lib/db';

export async function GET() {
  const db = createDbClient();
  const bountiesList = await db.query.bounties.findMany({ where: { status: 'open' } });
  return NextResponse.json({ bounties: bountiesList });
}

export async function POST(request: Request) {
  const { posterId, title, description, targetCellId, targetCreatureName, targetPlayerId, reward } = await request.json();
  const db = createDbClient();
  const bountyId = uuid();
  await db.insert('bounties').values({
    id: bountyId, poster_id: posterId, title, description,
    target_cell_id: targetCellId || null, target_creature_name: targetCreatureName || null,
    target_player_id: targetPlayerId || null, reward, status: 'open',
    claimed_by: null, posted_at: new Date().toISOString(), expires_at: null,
  });
  return NextResponse.json({ bountyId, message: 'Bounty posted.' }, { status: 201 });
}
