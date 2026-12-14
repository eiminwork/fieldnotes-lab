"use client";

import { useContext, useCallback, useRef } from "react";
import { StoryContext, type StoryContextValue } from "@/context/StoryContext";
import type {
  Panel, StoryActionApiResponse, CharacterCreateApiResponse,
  TravelApiResponse, CellsApiResponse,
  WorldState, WorldChronicle, WorldEvent,
} from "@/lib/types";
import { LS_PLAYER_SESSION_KEY, STARTING_CELL_X, STARTING_CELL_Y } from "@/lib/constants";
import { getSupabaseBrowserClient } from "@/lib/supabase";

/**
 * Custom hook that provides the StoryContext and all multiplayer operations.
 * Now includes world state, chronicles, and event fetching.
 */
export function useStory(): StoryContextValue & {
  createCharacter: (concept: string, realm?: string) => Promise<void>;
  submitAction: (action: string) => Promise<void>;
  hydrateFromStorage: () => Promise<void>;
  travelToCell: (cellX: number, cellY: number) => Promise<void>;
  fetchAllCells: () => Promise<void>;
  fetchWorldState: () => Promise<void>;
  fetchChronicles: () => Promise<void>;
  fetchWorldEvents: () => Promise<void>;
  subscribeToCell: (cellId: string) => Promise<() => void>;
} {
  const ctx = useContext(StoryContext);
  if (!ctx) {
    throw new Error("useStory must be used within a StoryProvider");
  }

  const {
    state, hydrate, setCharacter, addPanel, addPanelGroup, setLoading, setError, resetStory,
    setCurrentCell, setCellPanels, setKnownCells, setPlayersInCell,
    setWorldEvents, addWorldEvent, setWorldState, setWorldChronicles,
  } = ctx;

  const channelUnsubscribeRef = useRef<(() => void) | null>(null);
  // Double-submit guard — prevents creating 2 characters from rapid clicks
  const isSubmittingRef = useRef(false);

  // =========================================================================
  // Hydrate from localStorage (can be called multiple times — no guard)
  // =========================================================================
  const hydrateFromStorage = useCallback(async (): Promise<boolean> => {
    try {
      const playerId = localStorage.getItem("oracle_player_id");
      if (playerId) {
        // Step 1: Restore cached session from LS_PLAYER_SESSION_KEY
        const raw = localStorage.getItem(LS_PLAYER_SESSION_KEY);
        if (raw) {
          try {
            const cached = JSON.parse(raw);
            if (cached && cached.playerId) {
              hydrate({
                hasCharacter: true,
                playerId: cached.playerId,
                characterName: cached.characterName || "",
                characterDescription: cached.characterDescription || "",
                characterAnchorImage: cached.characterAnchorImage || "",
                currentCellId: cached.currentCellId || null,
                currentCellX: cached.currentCellX ?? 0,
                currentCellY: cached.currentCellY ?? 0,
                panels: Array.isArray(cached.panels) ? cached.panels : [],
                storySummary: cached.storySummary || "",
                actionSuggestions: Array.isArray(cached.actionSuggestions) ? cached.actionSuggestions : [],
                isLoading: false,
                error: null,
              });
              return true; // Done — no need to hit /api/auth/me for this session
            }
          } catch {
            // Corrupted cache — fall through to API fetch below
          }
        }

        // Step 2: If no valid cached session, fetch fresh from API
        // Cookie is sent automatically with the request
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const session = await res.json();
          const activeChar = session.activeCharacter;
          hydrate({
            playerId: session.playerId || playerId,
            characterName: activeChar?.characterName || session.characterName || "",
            characterDescription: activeChar?.characterDescription || session.characterDescription || "",
            characterAnchorImage: activeChar?.panels?.[0]?.imageUrl || session.characterAnchorImage || "",
            storySummary: activeChar?.storySummary || session.storySummary || "",
            currentCellId: activeChar?.currentCellId || null,
            panels: Array.isArray(activeChar?.panels) ? activeChar.panels : [],
            inventory: activeChar?.inventory || { items: [], maxSlots: 20 },
            equippedItems: activeChar?.equippedItems || {},
            hasCharacter: !!activeChar,
          });
          return !!activeChar;
        }
      }
    } catch (error) {
      console.warn("[useStory] Failed to hydrate from localStorage:", error);
    }
    return false;
  }, [hydrate]);

  // =========================================================================
  // Create character — POST /api/character/create
  // =========================================================================
  const createCharacter = useCallback(async (concept: string, realm?: string) => {
    if (!concept.trim() || isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/character/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ concept, realm: realm || "murim" }),
      });
      const json: CharacterCreateApiResponse = await response.json();

      if (!response.ok || !json.success || !json.data) {
        throw new Error(json.error || "Failed to create character");
      }

      const { playerId, characterName, characterDescription, panel, storySummary, actionSuggestions, characterAnchorImage } = json.data;

      // Step 1: Set character + first panel
      setCharacter({
        playerId, characterName, characterDescription, characterAnchorImage,
        panel, storySummary, actionSuggestions,
      });

      // Step 2: Fetch character's actual spawn cell from /api/auth/me
      // Cookie is sent automatically
      const meRes = await fetch("/api/auth/me");
      if (meRes.ok) {
        const session = await meRes.json();
        const activeChar = session.activeCharacter;
        if (activeChar?.currentCellId) {
          // Cell is always created at (STARTING_CELL_X, STARTING_CELL_Y)
          const travelRes = await fetch("/api/travel", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ cellX: STARTING_CELL_X, cellY: STARTING_CELL_Y, playerId }),
          });
          if (travelRes.ok) {
            const travelJson: TravelApiResponse = await travelRes.json();
            if (travelJson.success && travelJson.data) {
              const { cell, panels, playersInCell } = travelJson.data;
              setCurrentCell(cell.id, cell.x, cell.y);
              if (panels && panels.length > 0) {
                setCellPanels(panels, playersInCell || []);
              }
            }
          }
        }
      }
    } catch (error: any) {
      console.error("[useStory] Character creation failed:", error);
      setError(error.message || "The ink brush falters... Try again, young cultivator.");
    } finally {
      setLoading(false);
      isSubmittingRef.current = false;
    }
  }, [setCharacter, setLoading, setError, setCurrentCell, setCellPanels]);

  // =========================================================================
  // Submit action — POST /api/story/action
  // =========================================================================
  const submitAction = useCallback(async (action: string) => {
    if (!action.trim() || !state.hasCharacter || state.isLoading || isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const previousPanel = state.panels.length > 0 ? state.panels[state.panels.length - 1] : null;
      const previousPanelImage = previousPanel?.imageUrl || state.characterAnchorImage;
      const recentHistory = state.panels.slice(-5).map((p: any) => p.narrativeText || p.description || '');

      const response = await fetch("/api/story/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action, storySummary: state.storySummary, characterAnchorImage: state.characterAnchorImage,
          previousPanelImage, recentHistory, cellX: state.currentCellX, cellY: state.currentCellY,
          cellId: state.currentCellId, playerId: state.playerId, characterDescription: state.characterDescription,
        }),
        signal: AbortSignal.timeout(45000),
      });
      const json: StoryActionApiResponse = await response.json();

      if (!response.ok || !json.success || !json.data) {
        throw new Error(json.error || "Failed to resolve action");
      }

      const { panel, panels, updatedStorySummary, actionSuggestions, isConsistent } = json.data;

      if (panels && panels.length > 1) {
        const panelsWithPlayer = panels.map((p) => ({
          ...p, playerId: state.playerId, playerName: state.characterName,
          playerAnchorImage: state.characterAnchorImage, isConsistent: isConsistent ?? false,
        }));
        addPanelGroup({ panels: panelsWithPlayer, updatedStorySummary, actionSuggestions });
      } else {
        const panelWithPlayer: Panel = {
          ...(panel || (panels ? panels[0] : panel)),
          playerId: state.playerId, playerName: state.characterName,
          playerAnchorImage: state.characterAnchorImage, isConsistent: isConsistent ?? false,
        };
        addPanel({ panel: panelWithPlayer, updatedStorySummary, actionSuggestions });
      }
    } catch (error: any) {
      console.error("[useStory] Action failed:", error);
      setError(error.message || "The brush hesitates... Try again.");
    } finally {
      setLoading(false);
      isSubmittingRef.current = false;
    }
  }, [state, setLoading, setError, addPanel, addPanelGroup]);

  // =========================================================================
  // Travel to cell
  // =========================================================================
  const travelToCell = useCallback(async (cellX: number, cellY: number) => {
    setLoading(true);
    try {
      const playerId = state.playerId;
      const response = await fetch("/api/travel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cellX, cellY, playerId }),
      });
      if (response.ok) {
        const json: TravelApiResponse = await response.json();
        if (json.success && json.data) {
          const { cell, panels, playersInCell } = json.data;
          setCurrentCell(cell.id, cell.x, cell.y);
          setCellPanels(panels || [], playersInCell || []);
        }
      }
    } catch (error) {
      console.error("[useStory] Travel failed:", error);
    } finally {
      setLoading(false);
    }
  }, [state.playerId, setLoading, setCurrentCell, setCellPanels]);

  // =========================================================================
  // Fetch all known cells
  // =========================================================================
  const fetchAllCells = useCallback(async () => {
    try {
      const response = await fetch("/api/cells");
      if (response.ok) {
        const json: CellsApiResponse = await response.json();
        if (json.success && Array.isArray(json.data)) {
          setKnownCells(json.data);
        } else if (json.success && (json.data as any)?.cells) {
          setKnownCells((json.data as any).cells);
        }
      }
    } catch (error) {
      console.warn("[useStory] Failed to fetch cells:", error);
    }
  }, [setKnownCells]);

  // =========================================================================
  // Fetch world state (game time, season, tension)
  // =========================================================================
  const fetchWorldState = useCallback(async () => {
    try {
      const response = await fetch("/api/world/state");
      if (response.ok) {
        const json = await response.json();
        if (json.success && json.data?.worldState) {
          setWorldState(json.data.worldState as WorldState);
        }
      }
    } catch (error) {
      console.warn("[useStory] Failed to fetch world state:", error);
    }
  }, [setWorldState]);

  // =========================================================================
  // Fetch world chronicles (death notices, announcements)
  // =========================================================================
  const fetchChronicles = useCallback(async () => {
    try {
      const response = await fetch("/api/world/chronicles");
      if (response.ok) {
        const json = await response.json();
        if (json.success && json.data?.chronicles) {
          setWorldChronicles(json.data.chronicles as WorldChronicle[]);
        }
      }
    } catch (error) {
      console.warn("[useStory] Failed to fetch chronicles:", error);
    }
  }, [setWorldChronicles]);

  // =========================================================================
  // Fetch active world events
  // =========================================================================
  const fetchWorldEvents = useCallback(async () => {
    try {
      const response = await fetch("/api/world/events");
      if (response.ok) {
        const json = await response.json();
        if (json.success && json.data?.events) {
          setWorldEvents(json.data.events as WorldEvent[]);
        }
      }
    } catch (error) {
      console.warn("[useStory] Failed to fetch world events:", error);
    }
  }, [setWorldEvents]);

  // =========================================================================
  // Subscribe to Supabase Realtime for a cell
  // =========================================================================
  const subscribeToCell = useCallback(async (cellId: string): Promise<() => void> => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return () => {};

    if (channelUnsubscribeRef.current) {
      channelUnsubscribeRef.current();
      channelUnsubscribeRef.current = null;
    }

    const channel = supabase.channel(`cell:${cellId}`);
    channel
      .on("broadcast", { event: "panel" }, (payload) => {
        const newPanel = payload.payload as Panel;
        if (newPanel) {
          addPanel({ panel: { ...newPanel, isConsistent: false }, updatedStorySummary: "", actionSuggestions: [] as string[] });
        }
      })
      .on("broadcast", { event: "presence" }, (payload) => {
        if (payload.payload?.players) setPlayersInCell(payload.payload.players);
      })
      .subscribe();

    const unsubscribe = () => { supabase.removeChannel(channel); };
    channelUnsubscribeRef.current = unsubscribe;
    return unsubscribe;
  }, [addPanel, setPlayersInCell]);

  return {
    state, createCharacter, submitAction, hydrateFromStorage,
    travelToCell, fetchAllCells, fetchWorldState, fetchChronicles,
    fetchWorldEvents, subscribeToCell, resetStory, setError,
  } as unknown as StoryContextValue & {
    createCharacter: (concept: string, realm?: string) => Promise<void>;
    submitAction: (action: string) => Promise<void>;
hydrateFromStorage: () => Promise<boolean>;
    travelToCell: (cellX: number, cellY: number) => Promise<void>;
    fetchAllCells: () => Promise<void>;
    fetchWorldState: () => Promise<void>;
    fetchChronicles: () => Promise<void>;
    fetchWorldEvents: () => Promise<void>;
    subscribeToCell: (cellId: string) => Promise<() => void>;
  };
}