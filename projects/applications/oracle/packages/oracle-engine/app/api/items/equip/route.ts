import { NextResponse } from 'next/server';
import { createDbClient } from '@/lib/db';

export async function POST(request: Request) {
  const { characterId, itemId, slot } = await request.json();
  if (!characterId || !itemId || !slot) return NextResponse.json({ error: 'INVALID_INPUT', message: 'characterId, itemId, and slot are required.' }, { status: 400 });

  const db = createDbClient();
  const character = await db.query.characters.findFirst({ where: { id: characterId } });
  if (!character) return NextResponse.json({ error: 'CHARACTER_NOT_FOUND', message: 'Character not found.' }, { status: 404 });

  const item = await db.query.items.findFirst({ where: { id: itemId } });
  if (!item) return NextResponse.json({ error: 'ITEM_NOT_FOUND', message: 'Item not found.' }, { status: 404 });

  const equippedItems = typeof character.equipped_items === 'string' ? JSON.parse(character.equipped_items) : (character.equipped_items || {});
  equippedItems[slot] = itemId;

  await db.update('characters').set({ equipped_items: JSON.stringify(equippedItems), current_outfit: JSON.stringify(equippedItems) }).where({ id: characterId });
  return NextResponse.json({ characterId, equippedItems, message: `${item.name} equipped to ${slot}.` });
}
