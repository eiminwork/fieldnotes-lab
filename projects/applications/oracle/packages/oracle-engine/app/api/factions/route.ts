import { NextResponse } from 'next/server';
import { createDbClient } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const db = createDbClient();
  const allFactions = await db.query.factions.findMany();
  return NextResponse.json({ factions: allFactions });
}
