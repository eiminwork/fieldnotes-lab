import { NextResponse } from 'next/server';
import { v4 as uuid } from 'uuid';
import { createDbClient } from '@/lib/db';

export async function POST(request: Request) {
  const { characterId, cellId, resourceNodeId } = await request.json();
  if (!characterId || !cellId) return NextResponse.json({ error: 'INVALID_INPUT', message: 'characterId and cellId are required.' }, { status: 400 });

  const db = createDbClient();
  const cell = await db.query.cells.findFirst({ where: { id: cellId } });
  if (!cell) return NextResponse.json({ error: 'CELL_NOT_FOUND', message: 'Cell not found.' }, { status: 404 });

  const resourceNodes = typeof cell.resource_nodes === 'string' ? JSON.parse(cell.resource_nodes) : (cell.resource_nodes || []);
  const node = resourceNodeId ? resourceNodes.find((n: any) => n.id === resourceNodeId) : resourceNodes[Math.floor(Math.random() * resourceNodes.length)];

  if (!node || node.quantityRemaining <= 0) {
    return NextResponse.json({ gatheringSuccess: false, message: 'No resources available to gather here.', gatheredItem: null });
  }

  node.quantityRemaining--;
  const updatedNodes = resourceNodes.map((n: any) => n.id === node.id ? node : n);
  await db.update('cells').set({ resource_nodes: JSON.stringify(updatedNodes) }).where({ id: cellId });

  const itemId = uuid();
  const itemName = `${node.name} (Fresh)`;
  await db.insert('items').values({
    id: itemId, name: itemName, category: 'material', rarity: node.rarity || 'common',
    description: `Harvested from ${node.name} in ${cell.name}.`, realm: cell.realm,
    owner_character_id: characterId, is_stackable: true, max_stack: 999,
    tags: JSON.stringify(['gathered', node.type]),
    provenance: JSON.stringify({ previousOwners: [characterId], notableDeeds: [] }),
  });

  const character = await db.query.characters.findFirst({ where: { id: characterId } });
  if (character) {
    const inventory = typeof character.inventory === 'string' ? JSON.parse(character.inventory) : (character.inventory || { items: [], maxSlots: 20 });
    inventory.items.push({ itemId, quantity: 1, acquiredAt: new Date().toISOString(), isEquipped: false });
    await db.update('characters').set({ inventory: JSON.stringify(inventory) }).where({ id: characterId });
  }

  return NextResponse.json({
    gatheringSuccess: true,
    gatheredItem: { id: itemId, name: itemName, category: 'material', rarity: node.rarity },
    nodeRemaining: node.quantityRemaining,
    message: `You gather ${itemName} from ${node.name}.`,
  });
}
