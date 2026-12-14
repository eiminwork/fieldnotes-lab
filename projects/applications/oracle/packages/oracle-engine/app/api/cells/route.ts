/**
 * GET /api/cells
 *
 * Returns all known cells for the Atlas map.
 * DB columns are snake_case; we map to the client-facing Cell type.
 */

import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase";
import { dbCellToClient } from "@/lib/cell-helpers";
import type { CellsApiResponse, Cell } from "@/lib/types";

export async function GET() {
  try {
    const supabase = createSupabaseServerClient();

    const { data: cells, error } = await supabase
      .from("cells")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) throw error;

    // Get panel count for each cell
    const cellIds = (cells || []).map((c) => c.id);

    const { data: panelCounts } = await supabase
      .from("panels")
      .select("cell_id")
      .in("cell_id", cellIds);

    const panelCountMap = new Map<string, number>();
    (panelCounts || []).forEach((p) => {
      panelCountMap.set(p.cell_id, (panelCountMap.get(p.cell_id) || 0) + 1);
    });

    const mapped: Cell[] = (cells || []).map((c) => {
      const cell = dbCellToClient(c as any);
      cell.panelCount = panelCountMap.get(c.id) || 0;
      return cell;
    });

    const response: CellsApiResponse = {
      success: true,
      data: { cells: mapped },
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error: any) {
    console.error("[Cells] Error:", error);
    return NextResponse.json(
      { success: false, error: "Could not read the Atlas scrolls." },
      { status: 500 }
    );
  }
}