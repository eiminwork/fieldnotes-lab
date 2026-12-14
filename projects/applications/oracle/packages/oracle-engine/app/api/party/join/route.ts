import { NextResponse } from "next/server";
import { createDbClient } from "@/lib/db";
import { v4 as uuid } from "uuid";

export async function POST(request: Request) {
  try {
    const { partyId, characterId } = await request.json();
    if (!partyId || !characterId) return NextResponse.json({ error: "INVALID_INPUT", message: "partyId and characterId are required." }, { status: 400 });
    const db = createDbClient();
    const party = await db.query.parties.findFirst({ where: { id: partyId } });
    if (!party) return NextResponse.json({ error: "PARTY_NOT_FOUND", message: "Party not found." }, { status: 404 });
    const members = typeof party.members === "string" ? JSON.parse(party.members) : (party.members || []);
    if (members.some((m: any) => m.characterId === characterId)) {
      return NextResponse.json({ error: "ALREADY_MEMBER", message: "You are already in this party." }, { status: 400 });
    }
    members.push({ characterId, role: "member", joinedAt: new Date().toISOString() });
    await db.update("parties").set({ members: JSON.stringify(members) }).where({ id: partyId });
    return NextResponse.json({ partyId, memberCount: members.length, message: "Joined party." });
  } catch (err: any) {
    return NextResponse.json({ error: "JOIN_FAILED", message: err.message }, { status: 500 });
  }
}