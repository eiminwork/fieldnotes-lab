import { NextResponse } from "next/server";
import { createDbClient } from "@/lib/db";

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: { cellId: string } }) {
  try {
    const db = createDbClient();
    const cell = await db.query.cells.findFirst({ where: { id: params.cellId } });
    if (!cell) return NextResponse.json({ error: "CELL_NOT_FOUND", message: "Cell not found." }, { status: 404 });

    const features = typeof cell.features === "string" ? JSON.parse(cell.features) : (cell.features || []);
    const graves = (features || []).filter((f: any) => f.type === "grave");

    return NextResponse.json({ cellId: params.cellId, graves, count: graves.length });
  } catch (err: any) {
    return NextResponse.json({ error: "GRAVES_FAILED", message: err.message }, { status: 500 });
  }
}