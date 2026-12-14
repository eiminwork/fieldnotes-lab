/**
 * GET /api/world/events — returns active world events
 * World events are "voting" events where players influence the world narrative.
 * DB columns are snake_case; we map to client-facing WorldEvent type.
 */

import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase";
import type { WorldEvent, WorldEventsApiResponse } from "@/lib/types";

export async function GET() {
  try {
    const supabase = createSupabaseServerClient();

    const { data: events, error } = await supabase
      .from("events")
      .select("*")
      .in("status", ["pending", "active"])
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) throw error;

    const mapped: WorldEvent[] = (events || []).map((e: any) => ({
      id: e.id,
      type: e.tier,
      title: e.title,
      description: e.description,
      realm: e.realm,
      status: e.status,
      isGlobal: (e.affected_cell_ids || []).length > 10 || false,
      affectedCellIds: Array.isArray(e.affected_cell_ids) ? (e.affected_cell_ids as string[]) : [],
      createdAt: e.created_at,
      expiresAt: e.expires_at,
    }));

    return NextResponse.json({ success: true, data: { events: mapped } });
  } catch (err: any) {
    console.error('[World Events] Error:', err);
    return NextResponse.json(
      { success: false, error: 'Could not read the world events.' },
      { status: 500 }
    );
  }
}