import { NextResponse } from "next/server";
import { v4 as uuid } from "uuid";
import { createDbClient } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const { characterId, name } = await request.json();
    if (!characterId) return NextResponse.json({ error: "INVALID_INPUT", message: "characterId is required." }, { status: 400 });

    const db = createDbClient();
    const partyId = uuid();
    await db.insert("parties").values({
      id: partyId,
      leader_character_id: characterId,
      members: JSON.stringify([{ characterId, role: "leader", joinedAt: new Date().toISOString() }]),
      name: name || null,
      is_raid_group: false,
      created_at: new Date().toISOString(),
    });
    return NextResponse.json({ partyId, leaderId: characterId, name: name || null, memberCount: 1, message: "Party created." }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: "PARTY_CREATE_FAILED", message: err.message }, { status: 500 });
  }
}