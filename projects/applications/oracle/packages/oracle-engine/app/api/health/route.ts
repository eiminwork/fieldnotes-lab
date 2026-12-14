import { NextResponse } from 'next/server';
import { createDbClient } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  let dbConnected = false;
  try {
    const db = createDbClient();
    await db.query.players.findFirst();
    dbConnected = true;
  } catch {
    dbConnected = false;
  }

  return NextResponse.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    db: dbConnected ? 'connected' : 'disconnected',
    uptime: process.uptime(),
  });
}