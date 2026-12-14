import { NextResponse } from 'next/server';
import { createDbClient } from '@/lib/db';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const characterId = searchParams.get('characterId');
  if (!characterId) return NextResponse.json({ error: 'INVALID_INPUT', message: 'characterId is required.' }, { status: 400 });

  const db = createDbClient();
  
  // Try as character ID first
  let character = await db.query.characters.findFirst({ where: { id: characterId } });
  
  // If not found, try as player ID (get active character)
  if (!character) {
    const player = await db.query.players.findFirst({ where: { id: characterId } });
    if (player?.active_character_id) {
      character = await db.query.characters.findFirst({ where: { id: player.active_character_id } });
    }
    // Even if player has no active character, return empty inventory
    if (!character) {
      return NextResponse.json({ characterId, inventory: { items: [], maxSlots: 20 }, equippedItems: {} });
    }
  }

  const inventory = typeof character.inventory === 'string' ? JSON.parse(character.inventory) : (character.inventory || { items: [], maxSlots: 20 });
  const equipped = typeof character.equipped_items === 'string' ? JSON.parse(character.equipped_items) : (character.equipped_items || {});
  return NextResponse.json({ characterId: character.id, inventory, equippedItems: equipped });
}