/**
 * GET /api/world/state — returns the current world state (game time, season, tension)
 * POST /api/world/state — updates the world state (admin/system use)
 *
 * If no world_state row exists in the DB, this route auto-creates one.
 * This prevents the "empty world_state" issue where the frontend gets
 * a virtual response but the DB never gets seeded.
 */

import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase";
import type { WorldState, WorldStateApiResponse } from "@/lib/types";

const DEFAULT_WORLD_STATE_ID = '00000000-0000-0000-0000-000000100001';

export async function GET() {
  try {
    const supabase = createSupabaseServerClient();

    // Try to find existing world state
    let { data: ws, error } = await supabase
      .from("world_state")
      .select("*")
      .eq("id", DEFAULT_WORLD_STATE_ID)
      .maybeSingle();

    if (error) throw error;

    // If no row exists, CREATE one with default values
    if (!ws) {
      const { error: insertError } = await supabase
        .from("world_state")
        .insert({
          id: DEFAULT_WORLD_STATE_ID,
          game_year: 1,
          game_month: 1,
          game_day: 1,
          game_hour: 6,
          moon_phase: 'new_moon',
          season: 'spring',
          global_tension: 0,
          realm_states: JSON.stringify({
            murim: { tension: 0, activeEvents: [] },
            magic: { tension: 0, activeEvents: [] },
            modern: { tension: 0, activeEvents: [] },
          }),
          global_overrides: JSON.stringify([]),
          active_mythic_event: null,
          updated_at: new Date().toISOString(),
        });

      if (insertError && !insertError.message?.includes('duplicate key')) {
        throw insertError;
      }

      // Re-fetch the row we just inserted
      const { data: newWs, error: refetchError } = await supabase
        .from("world_state")
        .select("*")
        .eq("id", DEFAULT_WORLD_STATE_ID)
        .maybeSingle();

      if (refetchError) throw refetchError;
      ws = newWs;
    }

    if (!ws) {
      // Still no row — this shouldn't happen but return a safe fallback
      return NextResponse.json({
        success: true,
        data: {
          worldState: {
            id: DEFAULT_WORLD_STATE_ID,
            gameYear: 1,
            gameMonth: 1,
            gameDay: 1,
            gameHour: 6,
            moonPhase: 'new_moon',
            season: 'spring',
            globalTension: 0,
            activeMythicEvent: null,
            updatedAt: new Date().toISOString(),
          },
        },
      });
    }

    const worldState: WorldState = {
      id: ws.id,
      gameYear: ws.game_year,
      gameMonth: ws.game_month,
      gameDay: ws.game_day,
      gameHour: ws.game_hour,
      moonPhase: ws.moon_phase,
      season: ws.season,
      globalTension: ws.global_tension,
      activeMythicEvent: ws.active_mythic_event,
      updatedAt: ws.updated_at,
    };

    return NextResponse.json({ success: true, data: { worldState } });
  } catch (err: any) {
    console.error('[World State] Error:', err);
    return NextResponse.json(
      { success: false, error: 'Could not divine the world state.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const supabase = createSupabaseServerClient();

    // First ensure a row exists (upsert)
    const updateData: {
      game_year?: number; game_month?: number; game_day?: number; game_hour?: number;
      moon_phase?: string; season?: string; global_tension?: number;
      active_mythic_event?: string | null; updated_at: string;
    } = { updated_at: new Date().toISOString() };
    if (body.gameYear !== undefined) updateData.game_year = body.gameYear;
    if (body.gameMonth !== undefined) updateData.game_month = body.gameMonth;
    if (body.gameDay !== undefined) updateData.game_day = body.gameDay;
    if (body.gameHour !== undefined) updateData.game_hour = body.gameHour;
    if (body.moonPhase !== undefined) updateData.moon_phase = body.moonPhase;
    if (body.season !== undefined) updateData.season = body.season;
    if (body.globalTension !== undefined) updateData.global_tension = body.globalTension;
    if (body.activeMythicEvent !== undefined) updateData.active_mythic_event = body.activeMythicEvent;

    const { error } = await supabase
      .from("world_state")
      .update(updateData)
      .eq("id", DEFAULT_WORLD_STATE_ID);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[World State] Update error:', err);
    return NextResponse.json(
      { success: false, error: 'Could not update the world state.' },
      { status: 500 }
    );
  }
}