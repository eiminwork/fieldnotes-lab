import { NextResponse } from "next/server";
import { createDbClient } from "@/lib/db";

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: { legacyId: string } }) {
  try {
    const db = createDbClient();
    const legacy = await db.query.legacy_records.findFirst({ where: { id: params.legacyId } });
    if (!legacy) return NextResponse.json({ error: "TOME_NOT_FOUND", message: "This tome has faded from the shelves." }, { status: 404 });

    const panels = await db.query.panels.findMany({ where: { character_id: legacy.character_id } });
    const annotations = typeof legacy.annotations === "string" ? JSON.parse(legacy.annotations) : (legacy.annotations || []);

    return NextResponse.json({
      id: legacy.id,
      characterName: legacy.character_name,
      speciesName: legacy.species_name,
      realm: legacy.realm,
      storySummary: legacy.story_summary,
      tombstoneText: legacy.tombstone_text,
      causeOfDeath: legacy.cause_of_death,
      panels: (panels || []).map((p: any) => ({
        id: p.id,
        imageUrl: p.image_url,
        narrativeText: p.narrative_text,
        sequence: p.sequence_number,
        createdAt: p.created_at,
      })),
      annotations,
      diedAt: legacy.died_at,
    });
  } catch (err: any) {
    return NextResponse.json({ error: "TOME_FAILED", message: "The pages blur before your eyes." }, { status: 500 });
  }
}