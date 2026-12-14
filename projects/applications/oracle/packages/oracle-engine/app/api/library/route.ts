import { NextResponse } from "next/server";
import { createDbClient } from "@/lib/db";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const realm = searchParams.get("realm");

    const db = createDbClient();
    const query: any = db.query.legacy_records;
    const legacies = realm
      ? await query.findMany({ where: { realm } })
      : await query.findMany({});

    const tomes = (legacies || []).map((l: any) => ({
      id: l.id,
      characterName: l.character_name,
      speciesName: l.species_name,
      realm: l.realm,
      totalPanels: l.total_panels || 0,
      tombstoneText: l.tombstone_text,
      diedAt: l.died_at,
    }));

    return NextResponse.json({ tomes, count: tomes.length });
  } catch (err: any) {
    console.error("[Library] Error:", err);
    return NextResponse.json({ error: "LIBRARY_FAILED", message: "The Eternal Library shelves are shifting..." }, { status: 500 });
  }
}