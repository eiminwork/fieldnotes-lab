import { NextResponse } from "next/server";
import { v4 as uuid } from "uuid";
import { createDbClient } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const { characterId, cellId, graveId, action } = await request.json();
    if (!characterId || !cellId || !graveId || !action) {
      return NextResponse.json({ error: "INVALID_INPUT", message: "characterId, cellId, graveId, and action are required." }, { status: 400 });
    }
    const db = createDbClient();
    const cell = await db.query.cells.findFirst({ where: { id: cellId } });
    if (!cell) return NextResponse.json({ error: "CELL_NOT_FOUND", message: "Cell not found." }, { status: 404 });

    const features = typeof cell.features === "string" ? JSON.parse(cell.features) : (cell.features || []);
    const grave = features.find((f: any) => f.id === graveId && f.type === "grave");
    if (!grave) return NextResponse.json({ error: "GRAVE_NOT_FOUND", message: "Grave not found." }, { status: 404 });

    let response: string;
    if (action === "pay_respects") {
      response = `You bow before ${grave.name}. A moment of silence. The wind carries your respect to the ancestors.`;
    } else if (action === "leave_offering") {
      response = `You place an offering at ${grave.name}. The ground seems to warm slightly — gratitude from beyond.`;
    } else if (action === "claim_scroll") {
      const scrollId = uuid();
      response = `You find a Legend Scroll hidden near ${grave.name}. Their legacy continues through you.`;
      try {
        await db.insert("items").values({
          id: scrollId,
          name: `Legend Scroll: ${grave.name.replace("Grave of ", "")}'s Legacy`,
          description: "A fragment of a fallen cultivator's wisdom.",
          type: "legend_scroll",
          owner_id: characterId,
        });
      } catch { /* ignore */ }
    } else {
      return NextResponse.json({ error: "INVALID_ACTION", message: "Action must be 'pay_respects', 'leave_offering', or 'claim_scroll'." }, { status: 400 });
    }

    return NextResponse.json({ graveId, action, response, message: response });
  } catch (err: any) {
    return NextResponse.json({ error: "VISIT_FAILED", message: err.message }, { status: 500 });
  }
}