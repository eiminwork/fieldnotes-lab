/**
 * POST /api/cell/generate
 *
 * Generates a canonical top-down tile image for a cell using Flux-2-Pro.
 * The generated tile is stored in cells.map_tile_url for all future visitors.
 */

import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase";
import { dbCellToClient } from "@/lib/cell-helpers";
import type { CellGenerateApiResponse } from "@/lib/types";
import { pollTask } from "@/lib/polling";
import {
  TOKENMIX_FLUX_2_PRO_URL,
  FLUX_2_PRO_MODEL,
  MURIM_NEGATIVE_PROMPT,
  CELL_TILE_WIDTH,
  CELL_TILE_HEIGHT,
  FLUX_STEPS,
  FLUX_GUIDANCE,
  buildCellGenerationPrompt,
} from "@/lib/constants";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const cellId: string = body.cellId || "";

    if (!cellId) {
      return NextResponse.json(
        { success: false, error: "Cell ID is required." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseServerClient();

    // Fetch the cell
    const { data: cell, error: fetchError } = await supabase
      .from("cells")
      .select("*")
      .eq("id", cellId)
      .maybeSingle();

    if (fetchError || !cell) {
      return NextResponse.json(
        { success: false, error: "Cell not found." },
        { status: 404 }
      );
    }

    // If cell already has a map tile, return it
    if (cell.map_tile_url) {
      const response: CellGenerateApiResponse = {
        success: true,
        data: { cell: dbCellToClient(cell as any) },
      };
      return NextResponse.json(response, { status: 200 });
    }

    // Generate the cell tile
    const tokenmixKey = process.env.TOKENMIX_API_KEY;
    let tileUrl = "";

    if (tokenmixKey) {
      try {
        const prompt = buildCellGenerationPrompt(cell.description);

        const fluxRes = await fetch(TOKENMIX_FLUX_2_PRO_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${tokenmixKey}`,
          },
          body: JSON.stringify({
            model: FLUX_2_PRO_MODEL,
            prompt,
            negative_prompt: MURIM_NEGATIVE_PROMPT,
            width: CELL_TILE_WIDTH,
            height: CELL_TILE_HEIGHT,
            num_inference_steps: FLUX_STEPS,
            guidance_scale: FLUX_GUIDANCE,
          }),
          signal: AbortSignal.timeout(60000),
        });

        if (fluxRes.ok) {
          const fluxJson = await fluxRes.json();
          tileUrl = fluxJson.url || fluxJson.image_url || fluxJson.output?.url || fluxJson.output?.[0] || "";

          if (!tileUrl && fluxJson.id) {
            const result = await pollTask(fluxJson.id, {
              baseUrl: 'https://api.tokenmix.ai/v1',
              apiKey: tokenmixKey,
              maxRetries: 30,
              timeoutMs: 120_000,
              initialDelayMs: 2000,
              exponentialBackoff: true,
            });
            tileUrl = result.url || "";
          }
        }
      } catch (error: any) {
        console.error("[Cell Generate] Image generation failed:", error.message);
      }
    }

    // If no image generated, use a flat color placeholder
    if (!tileUrl) {
      const coords = parseCoordsFromId(cellId);
      tileUrl = generateCellPlaceholder(coords.x, coords.y);
    }

    // Update the cell with the generated tile
    const { error: updateError } = await supabase
      .from("cells")
      .update({ map_tile_url: tileUrl, updated_at: new Date().toISOString() })
      .eq("id", cellId);

    if (updateError) {
      console.error("[Cell Generate] Failed to update cell:", updateError.message);
    }

    // Return the updated cell
    const { data: updatedCell } = await supabase
      .from("cells")
      .select("*")
      .eq("id", cellId)
      .maybeSingle();

    const response: CellGenerateApiResponse = {
      success: true,
      data: { cell: updatedCell ? dbCellToClient(updatedCell as any) : dbCellToClient({ ...cell, map_tile_url: tileUrl } as any) },
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error: any) {
    console.error("[Cell Generate] Error:", error);
    return NextResponse.json(
      { success: false, error: "The landscape resisted the brush..." },
      { status: 500 }
    );
  }
}

function parseCoordsFromId(id: string): { x: number; y: number } {
  const match = id.match(/^[A-Z]-?(-?\d+),(-?\d+)$/);
  if (!match) return { x: 0, y: 0 };
  return { x: parseInt(match[1], 10), y: parseInt(match[2], 10) };
}

function generateCellPlaceholder(x: number, y: number): string {
  const hue = ((x * 7 + y * 13) % 36) * 10;
  const svgContent = `<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="bg" cx="50%" cy="50%" r="70%">
        <stop offset="0%" stop-color="hsl(${hue}, 20%, 15%)"/>
        <stop offset="100%" stop-color="#0d0904"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#bg)"/>
    <g opacity="0.15" stroke="#c4a747">
      <polygon points="256,40 470,160 470,380 256,500 42,380 42,160" fill="none" stroke-width="1"/>
      <circle cx="256" cy="270" r="80" fill="none" stroke-width="0.5"/>
    </g>
    <text x="256" y="420" text-anchor="middle" fill="#c4a74740" font-family="serif" font-size="14">Territory</text>
    <text x="256" y="444" text-anchor="middle" fill="#c4a74720" font-family="monospace" font-size="10">(${x}, ${y})</text>
  </svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svgContent.replace(/\n\s*/g, ' ')).toString('base64')}`;
}