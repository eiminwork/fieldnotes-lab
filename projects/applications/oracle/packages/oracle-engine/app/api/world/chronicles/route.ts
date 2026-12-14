/**
 * GET /api/world/chronicles — returns the world chronicles feed
 * World chronicles are the "newspaper" of the game world — broadcastable entries
 * for deaths, achievements, global events, faction changes, etc.
 */

import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase";
import type { WorldChronicle, WorldChroniclesApiResponse } from "@/lib/types";

export async function GET() {
  try {
    const supabase = createSupabaseServerClient();

    const { data: chronicles, error } = await supabase
      .from("world_chronicles")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;

    const mapped: WorldChronicle[] = (chronicles || []).map((c) => ({
      id: c.id,
      type: c.type,
      title: c.title,
      description: c.description,
      realm: c.realm,
      causedByCharacterId: c.caused_by_character_id,
      panelId: c.panel_id,
      isGlobal: c.is_global,
      createdAt: c.created_at,
    }));

    return NextResponse.json({ success: true, data: { chronicles: mapped } });
  } catch (err: any) {
    console.error('[World Chronicles] Error:', err);
    return NextResponse.json(
      { success: false, error: 'Could not read the world chronicles.' },
      { status: 500 }
    );
  }
}