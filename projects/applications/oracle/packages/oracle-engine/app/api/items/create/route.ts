import { NextResponse } from 'next/server';
import { v4 as uuid } from 'uuid';
import { createDbClient } from '@/lib/db';

export async function POST(request: Request) {
  const { name, category, rarity, description, realm, ownerCharacterId } = await request.json();
  const db = createDbClient();
  const itemId = uuid();
  await db.insert('items').values({
    id: itemId, name: name || 'Unnamed Item', category: category || 'material',
    rarity: rarity || 'common', description: description || 'A mysterious object.',
    realm: realm || 'universal', owner_character_id: ownerCharacterId || null,
    tags: JSON.stringify([]), capability_grants: JSON.stringify([]),
    provenance: JSON.stringify({ previousOwners: [], notableDeeds: [] }),
  });
  return NextResponse.json({ item: { id: itemId, name, category, rarity, description, realm } }, { status: 201 });
}
