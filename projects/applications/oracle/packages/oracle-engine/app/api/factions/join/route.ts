import { NextResponse } from 'next/server';
import { createDbClient } from '@/lib/db';

export async function POST(request: Request) {
  const { factionId, characterId } = await request.json();
  const db = createDbClient();
  const faction = await db.query.factions.findFirst({ where: { id: factionId } });
  if (!faction) return NextResponse.json({ error: 'FACTION_NOT_FOUND', message: 'No such faction.' }, { status: 404 });

  let members: any[] = [];
  try { members = JSON.parse(typeof faction.members === 'string' ? faction.members : JSON.stringify(faction.members)); } catch {}
  if (members.some((m: any) => m.characterId === characterId)) {
    return NextResponse.json({ error: 'ALREADY_IN_FACTION', message: 'Already a member.' }, { status: 400 });
  }
  members.push({ characterId, rank: 'initiate', joinedAt: new Date().toISOString(), contributions: 0, title: null });
  await db.update('factions').set({ members: JSON.stringify(members) }).where({ id: factionId });
  return NextResponse.json({ message: 'Join request accepted.' });
}
