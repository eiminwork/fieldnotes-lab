import { NextResponse } from "next/server";
import { v4 as uuid } from "uuid";
import { createDbClient } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const { legacyId, playerId, playerName, text, panelId } = await request.json();
    if (!legacyId || !playerId || !text) {
      return NextResponse.json({ error: "INVALID_INPUT", message: "legacyId, playerId, and text are required." }, { status: 400 });
    }
    const db = createDbClient();
    const legacy = await db.query.legacy_records.findFirst({ where: { id: legacyId } });
    if (!legacy) return NextResponse.json({ error: "TOME_NOT_FOUND", message: "Tome not found." }, { status: 404 });

    const annotations = typeof legacy.annotations === "string" ? JSON.parse(legacy.annotations) : (legacy.annotations || []);
    const annotation = { id: uuid(), playerId, playerName: playerName || "Anonymous", text, panelId: panelId || null, createdAt: new Date().toISOString() };
    annotations.push(annotation);

    await db.update("legacy_records").set({ annotations: JSON.stringify(annotations) }).where({ id: legacyId });
    return NextResponse.json({ annotation, message: "Annotation added to the Eternal Library." });
  } catch (err: any) {
    return NextResponse.json({ error: "ANNOTATE_FAILED", message: err.message }, { status: 500 });
  }
}