import { NextResponse } from 'next/server';
import { v4 as uuid } from 'uuid';
import { createDbClient } from '@/lib/db';

export async function POST(request: Request) {
  const { characterId, recipeName, itemType, materials, description } = await request.json();
  if (!characterId || !itemType) return NextResponse.json({ error: 'INVALID_INPUT', message: 'characterId and itemType are required.' }, { status: 400 });

  const db = createDbClient();
  const character = await db.query.characters.findFirst({ where: { id: characterId } });
  if (!character) return NextResponse.json({ error: 'CHARACTER_NOT_FOUND', message: 'Character not found.' }, { status: 404 });

  const materialList = materials || ['essence', 'will', 'focus'];
  const stepCount = Math.min(materialList.length + 1, 5);
  const steps = [];
  const stepActions = ['Prepare the base', 'Shape the raw material', 'Infuse with intent', 'Temper to perfection', 'Seal with a name'];
  for (let i = 0; i < stepCount; i++) {
    steps.push({ order: i + 1, instruction: `${stepActions[i]}: ${materialList[i] || 'essence'}`, difficulty: i === stepCount - 1 ? 'critical' : 'moderate' });
  }

  const success = Math.random() < 0.7;
  if (success) {
    const itemId = uuid();
    const itemName = recipeName || `${character.name}'s Crafted ${itemType}`;
    await db.insert('items').values({
      id: itemId, name: itemName, category: itemType, rarity: 'uncommon',
      description: description || `A ${itemType} crafted by ${character.name}.`,
      realm: character.realm, owner_character_id: characterId,
      tags: JSON.stringify(['crafted', itemType]),
      provenance: JSON.stringify({ previousOwners: [characterId], notableDeeds: [`Crafted by ${character.name}`] }),
    });

    const inventory = typeof character.inventory === 'string' ? JSON.parse(character.inventory) : (character.inventory || { items: [], maxSlots: 20 });
    inventory.items.push({ itemId, quantity: 1, acquiredAt: new Date().toISOString(), isEquipped: false });
    await db.update('characters').set({ inventory: JSON.stringify(inventory) }).where({ id: characterId });

    return NextResponse.json({ success: true, craftedItem: { id: itemId, name: itemName, category: itemType, rarity: 'uncommon' }, steps, message: `${itemName} has been crafted successfully.` });
  }
  return NextResponse.json({ success: false, steps, failureDescription: `The crafting attempt fails. Materials are lost.`, message: 'The creation crumbles. Try again.' });
}
