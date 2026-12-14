/**
 * GET /api/npcs/shop — Returns NPC shop inventory
 * POST /api/npcs/shop — Handles buying/selling with relationship-based pricing
 */
import { NextResponse } from "next/server";
import { createDbClient } from "@/lib/db";
import { v4 as uuid } from "uuid";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const npcId = searchParams.get("npcId");
    if (!npcId) return NextResponse.json({ error: "INVALID_INPUT", message: "npcId is required." }, { status: 400 });

    const db = createDbClient();
    const npc = await db.query.npcs.findFirst({ where: { id: npcId } });
    if (!npc) return NextResponse.json({ error: "NPC_NOT_FOUND", message: "Shopkeeper not found." }, { status: 404 });

    const shopInventory = typeof npc.shop_inventory === "string" ? JSON.parse(npc.shop_inventory) : (npc.shop_inventory || []);
    
    return NextResponse.json({
      npcId,
      npcName: npc.name,
      npcRole: npc.role,
      inventory: shopInventory,
      services: typeof npc.services === "string" ? JSON.parse(npc.services) : (npc.services || []),
    });
  } catch (err: any) {
    console.error("[NPC Shop] Error:", err);
    return NextResponse.json({ error: "SHOP_FAILED", message: "The shop cannot be opened." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { npcId, playerId, action, itemId, quantity } = await request.json();
    if (!npcId || !playerId || !action) {
      return NextResponse.json({ error: "INVALID_INPUT", message: "npcId, playerId, and action are required." }, { status: 400 });
    }

    const db = createDbClient();
    const npc = await db.query.npcs.findFirst({ where: { id: npcId } });
    if (!npc) return NextResponse.json({ error: "NPC_NOT_FOUND", message: "Shopkeeper not found." }, { status: 404 });

    const relationships = typeof npc.relationship_map === "string" ? JSON.parse(npc.relationship_map) : (npc.relationship_map || {});
    const disposition = relationships[playerId] || 0;
    const relationshipMultiplier = Math.max(0.5, 1 - (disposition / 200)); // better rep = lower prices

    if (action === "buy") {
      const price = Math.floor(100 * relationshipMultiplier);
      return NextResponse.json({ npcId, action: "buy", itemId, price: Math.max(1, price), quantity: quantity || 1, message: `Price offered: ${Math.max(1, price)} ink drops.` });
    } else if (action === "sell") {
      const price = Math.floor(50 * (2 - relationshipMultiplier)); // better rep = higher sell prices
      return NextResponse.json({ npcId, action: "sell", itemId, price: Math.max(1, price), quantity: quantity || 1, message: `Offer: ${Math.max(1, price)} ink drops.` });
    }

    return NextResponse.json({ error: "INVALID_ACTION", message: "Action must be 'buy' or 'sell'." }, { status: 400 });
  } catch (err: any) {
    console.error("[NPC Shop] Error:", err);
    return NextResponse.json({ error: "SHOP_FAILED", message: "Transaction failed." }, { status: 500 });
  }
}