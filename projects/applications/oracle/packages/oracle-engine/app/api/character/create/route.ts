/**
 * POST /api/character/create
 *
 * Character creation is now wired through OracleEngine (single source of
 * truth): the engine generates the creation sheet (DeepSeek-preferred LLM,
 * absorbing CREATION_SYSTEM_PROMPT), the first panel via SVGComposer, and
 * persists the character visual anchor (Flux → Supabase Storage, or SVG
 * fallback) for Tier-2/3 Flux consistency.
 *
 * This route keeps the DB plumbing the engine should NOT own:
 *   - player resolution / auto-creation
 *   - starting cell creation (terrain + cellName from the LLM sheet)
 *   - optional beast insertion + cell feature wiring
 * Everything else (LLM, panel, anchor) delegates to OracleEngine.
 */
import { NextResponse } from "next/server";
import { v4 as uuid } from "uuid";
import pino from "pino";
import { createDbClient } from "@/lib/db";
import { OracleEngine } from "@/src/services/oracle-engine";
import type { CharacterCreateApiResponse, Panel } from "@/lib/types";
import { creationLimiter } from "@/lib/rate-limiter";
import { getSessionFromCookies, verifySessionToken } from "@/lib/auth";

const logger = pino({ name: "Character" });
const engine = new OracleEngine({ logger });

export async function POST(request: Request) {
  const startTime = Date.now();
  try {
    const body = await request.json();
    const concept: string = (body.concept || "").trim();
    if (!concept) {
      return NextResponse.json({ success: false, error: "Describe your character concept, young cultivator." }, { status: 400 });
    }
    if (concept.length > 500) {
      return NextResponse.json({ success: false, error: "A shorter concept, please. The brush can only hold so much ink." }, { status: 400 });
    }
    const sanitizedConcept = concept.replace(/<[^>]*>/g, "").replace(/[\x00-\x1f\x7f-\x9f]/g, "");

    const realm: string = (body.realm || "murim").trim().toLowerCase();
    const validRealms = ["murim", "magic", "modern"];
    if (!validRealms.includes(realm)) {
      return NextResponse.json({ success: false, error: "Unknown realm. Choose murim, magic, or modern." }, { status: 400 });
    }

    // Rate limiting
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const rateCheck = creationLimiter.check(`ip:${ip}`);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { success: false, error: "The Oracle must rest between creations. Try again later.", retryAfter: rateCheck.retryAfter },
        { status: 429, headers: { "Retry-After": String(rateCheck.retryAfter) } }
      );
    }

    // =====================================================================
    // Resolve player ID from the httpOnly session cookie first (Task 6),
    // falling back to the Authorization header during rollout, then body.
    // =====================================================================
    let playerId: string | null = null;
    const cookieSession = await getSessionFromCookies();
    if (cookieSession?.playerId) {
      playerId = cookieSession.playerId;
    } else {
      const authHeader = request.headers.get("authorization") || "";
      const token = authHeader.replace("Bearer ", "");
      if (token) {
        try {
          const payload = verifySessionToken(token);
          if (payload) playerId = payload.playerId;
        } catch {}
      }
    }
    if (!playerId && body.playerId) {
      playerId = body.playerId;
    }

    const db = createDbClient();

    // Ensure player exists
    if (playerId) {
      const existing = await db.query.players.findFirst({ where: { id: playerId } });
      if (!existing) {
        try {
          await db.insert("players").values({
            id: playerId,
            email: `player_${playerId.substring(0, 8)}@oracle.local`,
            password_hash: "$2a$12$placeholder",
            display_name: `Cultivator_${playerId.substring(0, 6)}`,
            subscription_tier: "free",
            subscription_status: "active",
            ink_drops: 500,
            ink_drops_monthly_allowance: 500,
            character_slots: 1,
          });
        } catch (insertErr: any) {
          if (!insertErr.message?.includes("duplicate key")) {
            logger.warn({ err: insertErr.message }, "[Character] Player creation warning");
          }
        }
      }
    } else {
      playerId = uuid();
      try {
        await db.insert("players").values({
          id: playerId,
          email: `new_${playerId.substring(0, 8)}@oracle.local`,
          password_hash: "$2a$12$new_player",
          display_name: `Cultivator_${playerId.substring(0, 6)}`,
          subscription_tier: "free",
          subscription_status: "active",
          ink_drops: 500,
          ink_drops_monthly_allowance: 500,
          character_slots: 1,
        });
      } catch (err: any) {
        logger.warn({ err: err.message }, "[Character] New player creation warning");
      }
    }

    // =====================================================================
    // 1. Generate the creation sheet via the engine (single LLM call).
    //    DeepSeek-preferred → Tokenmix LLM → local rules.
    // =====================================================================
    const sheet = await engine.generateCharacterSheet(sanitizedConcept, realm);

    const terrain: string = sheet.terrain || "plains";
    const cellName: string = sheet.cellName || `${realm.charAt(0).toUpperCase() + realm.slice(1)} Threshold`;
    const prefix = realm.charAt(0).toUpperCase();
    // Use deterministic starting cell (0,0) so coords match getStartingCell()
    const cellX = 0;
    const cellY = 0;
    const cellId = `${prefix}-${cellX},${cellY}`;

    // =====================================================================
    // 2. Beast wiring (DB plumbing stays in the route). Combat is resolved
    //    narratively by the Oracle, not by stats.
    // =====================================================================
    let beastId: string | null = null;
    let beastName: string | null = null;
    const beastData = sheet.beast;
    if (beastData && beastData.name) {
      beastId = uuid();
      beastName = beastData.name;
      try {
        await db.insert("beasts").values({
          id: beastId,
          name: beastData.name,
          species: beastData.species || "Unknown Creature",
          realm,
          description: beastData.description || `A creature lurking near ${cellName}. ${beastData.behaviour || ""}`,
          spawn_cell_id: cellId,
          is_legendary: beastData.isLegendary || false,
          is_unique: false,
          combat_profile: JSON.stringify({ tier: "narrative" }),
          loot_pool: JSON.stringify([]),
          behavior_pattern: beastData.behaviour || "Roaming the area",
          current_state: JSON.stringify(["present"]),
          is_alive: true,
        });
      } catch (err: any) {
        logger.warn({ err: err.message }, "[Character] Beast insert failed");
      }
    }

    // =====================================================================
    // 3. Create the starting cell with the LLM's terrain + name.
    // =====================================================================
    const cellNpcs = beastId && beastName ? JSON.stringify([{ id: beastId, name: beastName, role: "beast" }]) : JSON.stringify([]);
    const cellFeatures = JSON.stringify([{
      id: uuid(), type: "settlement", name: cellName,
      description: `The awakening place of ${sheet.characterName}.`,
      imageUrl: null, ownerFactionId: null, isDiscoverable: false, discoveredBy: [],
    }]);

    const existingCell = await db.query.cells.findFirst({ where: { id: cellId } });
    if (!existingCell) {
      await db.insert("cells").values({
        id: cellId,
        realm,
        name: cellName,
        description: `A ${terrain} region in the ${realm} realm. ${sheet.characterDescription?.substring(0, 200) || ""}`,
        terrain,
        features: cellFeatures,
        resource_nodes: JSON.stringify([]),
        npcs: cellNpcs,
        players_present: JSON.stringify([]),
        is_explored: true,
        is_dungeon: false,
        global_overrides: JSON.stringify([]),
        world_tension: Math.floor(Math.random() * 20),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }).catch(() => {});
    }

    // If there's a beast, add it as a feature on the cell so it's visible
    if (beastId && beastName) {
      try {
        const freshCell = await db.query.cells.findFirst({ where: { id: cellId } });
        if (freshCell) {
          const existingFeatures = typeof (freshCell as any).features === "string"
            ? JSON.parse((freshCell as any).features)
            : ((freshCell as any).features || []);
          existingFeatures.push({
            id: beastId, type: "landmark", name: `${beastName} Lair`,
            description: `A ${beastData!.species || "creature"} has been spotted here.`,
            imageUrl: null, ownerFactionId: null, isDiscoverable: true, discoveredBy: [],
          });
          await db.update("cells").set({ features: JSON.stringify(existingFeatures) }).where({ id: cellId });
        }
      } catch (err: any) {
        logger.warn({ err: err.message }, "[Character] Beast feature update failed");
      }
    }

    // =====================================================================
    // 4. Delegate character + first panel + anchor generation to OracleEngine.
    // =====================================================================
    const result = await engine.createCharacter({
      playerId: playerId,
      realm,
      conceptDescription: sanitizedConcept,
      sheet,
      cellId,
    });

    // Update player's active character (the engine sets it too, but keep the
    // route-side allowance reset for compatibility).
    try {
      const playerRow = (await db.query.players.findFirst({ where: { id: playerId } })) as any;
      const isAdmin = playerRow?.email && process.env.ORACLE_ADMIN_EMAIL && playerRow.email === process.env.ORACLE_ADMIN_EMAIL;
      await db.update("players").set({
        active_character_id: result.characterId,
        ink_drops: isAdmin ? 999 : 500,
        ink_drops_monthly_allowance: isAdmin ? 999 : 500,
        ...(isAdmin ? { ink_drops_premium: 999, ink_drops_masterpiece: 999 } : {}),
        character_slots: 1,
      }).where({ id: playerId });
    } catch (err: any) {
      logger.warn({ err: err.message }, "[Character] Player update failed");
    }

    const panel: Panel = {
      id: result.firstPanel.id,
      imageUrl: result.firstPanel.image_url,
      narrativeText: result.firstPanel.description,
      speechBubbles: (sheet.speechBubbles || []) as any,
      createdAt: result.firstPanel.timestamp,
      sequence: 0,
      isConsistent: result.anchorEmbeddingId.startsWith("http"),
      playerId,
      playerName: result.characterName,
      playerAnchorImage: result.anchorEmbeddingId,
    };

    logger.info({ name: result.characterName, cell: cellName, terrain, latency: Date.now() - startTime }, "[Character] Created via OracleEngine");

    return NextResponse.json({
      success: true,
      data: {
        playerId,
        characterName: result.characterName,
        characterDescription: sheet.characterDescription ?? "",
        panel,
        storySummary: result.storySummary || "",
        actionSuggestions: result.actionSuggestions || ["Observe the surroundings", "Meditate quietly", "Explore the path ahead"],
        characterAnchorImage: result.anchorEmbeddingId,
      },
    });
  } catch (error: any) {
    logger.error({ err: error }, "[Character Creation] Error");
    return NextResponse.json({ success: false, error: "The ink stone cracks..." }, { status: 500 });
  }
}
