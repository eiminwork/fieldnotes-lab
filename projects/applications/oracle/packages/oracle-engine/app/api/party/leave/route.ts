import { NextResponse } from "next/server";
import { createDbClient } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const { partyId, characterId } = await request.json();
    if (!partyId || !characterId) return NextResponse.json({ error: "INVALID_INPUT", message: "partyId and characterId are required." }, { status: 400 });
    const db = createDbClient();
    const party = await db.query.parties.findFirst({ where: { id: partyId } });
    if (!party) return NextResponse.json({ error: "PARTY_NOT_FOUND", message: "Party not found." }, { status: 404 });
    const members = typeof party.members === "string" ? JSON.parse(party.members) : (party.members || []);
    const filteredMembers = members.filter((m: any) => m.characterId !== characterId);
    if (filteredMembers.length === members.length) return NextResponse.json({ error: "NOT_MEMBER", message: "You are not in this party." }, { status: 400 });
    if (filteredMembers.length === 0) {
      await db.delete("parties").where({ id: partyId });
      return NextResponse.json({ partyId, disbanded: true, message: "Party disbanded." });
    }
    await db.update("parties").set({ members: JSON.stringify(filteredMembers) }).where({ id: partyId });
    return NextResponse.json({ partyId, memberCount: filteredMembers.length, message: "Left party." });
  } catch (err: any) {
    return NextResponse.json({ error: "LEAVE_FAILED", message: err.message }, { status: 500 });
  }
}