import { NextResponse } from 'next/server';
import { v4 as uuid } from 'uuid';
import { createDbClient } from '@/lib/db';
import { AUCTION_FEE_PERCENT } from '@/lib/types/player';

export async function GET() {
  const db = createDbClient();
  const listings = await db.query.auction_listings.findMany({ where: { status: 'active' } });
  return NextResponse.json({ listings, feePercent: AUCTION_FEE_PERCENT });
}

export async function POST(request: Request) {
  try {
    const { sellerCharacterId, itemId, startingPrice, buyoutPrice } = await request.json();
    const db = createDbClient();
    const listingId = uuid();
    await db.insert('auction_listings').values({
      id: listingId, seller_character_id: sellerCharacterId, item_id: itemId,
      starting_price: startingPrice, buyout_price: buyoutPrice || null,
      status: 'active', expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      transaction_fee: 0, current_bid: null, highest_bidder_id: null,
      listed_at: new Date().toISOString(),
    });
    return NextResponse.json({ listingId, message: 'Item listed on the Tower Auction House.' }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: 'AUCTION_CREATE_FAILED', message: err.message }, { status: 500 });
  }
}
