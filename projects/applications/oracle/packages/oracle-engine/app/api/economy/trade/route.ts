import { NextResponse } from 'next/server';
import { v4 as uuid } from 'uuid';
import { createDbClient } from '@/lib/db';

export async function POST(request: Request) {
  const { fromCharacterId, toCharacterId, itemId, weAmount } = await request.json();
  const db = createDbClient();
  const txId = uuid();
  await db.insert('we_transactions').values({
    id: txId, from_id: fromCharacterId, to_id: toCharacterId,
    amount: weAmount || 0, reason: 'trade', reference_id: itemId,
    timestamp: new Date().toISOString(),
  });
  return NextResponse.json({ transactionId: txId, message: 'Trade completed.' });
}
