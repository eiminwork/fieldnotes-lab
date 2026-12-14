import { NextResponse } from "next/server";
import { createDbClient } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const { partyId, inviterCharacterId, inviteeCharacterId } = await request.json();
    if (!partyId || !inviterCharacterId || !inviteeCharacterId) {
      return NextResponse.json({ error: "INVALID_INPUT", message: "partyId, inviterCharacterId, and inviteeCharacterId are required." }, { status: 400 });
    }
    const db = createDbClient();
    const party = await db.query.parties.findFirst({ where: { id: partyId } });
    if (!party) return NextResponse.json({ error: "PARTY_NOT_FOUND", message: "Party not found." }, { status: 404 });
    const members = typeof party.members === "string" ? JSON.parse(party.members) : (party.members || []);
    if (members[0]?.characterId !== inviterCharacterId) {
      return NextResponse.json({ error: "NOT_LEADER", message: "Only the party leader can send invites." }, { status: 403 });
    }
    return NextResponse.json({ partyId, inviteeCharacterId, status: "pending", message: `Invite sent to ${inviteeCharacterId}.` });
  } catch (err: any) {
    return NextResponse.json({ error: "INVITE_FAILED", message: err.message }, { status: 500 });
  }
}