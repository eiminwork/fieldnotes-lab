"use client";

import React, { createContext, useReducer, useCallback, useEffect, type ReactNode } from "react";
import type { StoryState, Panel, PlayerPresence, Cell, WorldEvent, WorldState, WorldChronicle } from "@/lib/types";
import { DEFAULT_STORY_STATE, LS_PLAYER_SESSION_KEY } from "@/lib/constants";

// ============================================================================
// ACTION TYPES
// ============================================================================

type StoryAction =
  | { type: "HYDRATE"; payload: Partial<StoryState> }
  | { type: "SET_CHARACTER"; payload: { playerId: string; characterName: string; characterDescription: string; characterAnchorImage: string; panel: Panel; storySummary: string; actionSuggestions: string[]; awakeningPanels?: Panel[] } }
  | { type: "ADD_PANEL"; payload: { panel: Panel; updatedStorySummary: string; actionSuggestions: string[] } }
  | { type: "ADD_PANEL_GROUP"; payload: { panels: Panel[]; updatedStorySummary: string; actionSuggestions: string[] } }
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "SET_ERROR"; payload: string | null }
  | { type: "SET_CURRENT_CELL"; payload: { cellId: string; cellX: number; cellY: number } }
  | { type: "SET_CELL_PANELS"; payload: { panels: Panel[]; playersInCell: PlayerPresence[] } }
  | { type: "SET_KNOWN_CELLS"; payload: Cell[] }
  | { type: "SET_PLAYERS_IN_CELL"; payload: PlayerPresence[] }
  | { type: "SET_WORLD_EVENTS"; payload: WorldEvent[] }
  | { type: "ADD_WORLD_EVENT"; payload: WorldEvent }
  | { type: "SET_WORLD_STATE"; payload: WorldState | null }
  | { type: "SET_WORLD_CHRONICLES"; payload: WorldChronicle[] }
  | { type: "RESET_STORY" };

// ============================================================================
// REDUCER
// ============================================================================

function storyReducer(state: StoryState, action: StoryAction): StoryState {
  switch (action.type) {
    case "HYDRATE":
      return { ...state, ...action.payload, isLoading: false, error: null };

    case "SET_CHARACTER": {
      const { playerId, characterName, characterDescription, characterAnchorImage, panel, storySummary, actionSuggestions } = action.payload;
      return {
        ...state,
        hasCharacter: true,
        playerId,
        characterName,
        characterDescription,
        characterAnchorImage,
        panels: [panel],
        storySummary,
        actionSuggestions,
        isLoading: false,
        error: null,
      };
    }

    case "ADD_PANEL": {
      const { panel, updatedStorySummary, actionSuggestions } = action.payload;
      // Avoid duplicate panels (optimistic + real-time might overlap)
      if (state.panels.some((p) => p.id === panel.id)) {
        return { ...state, isLoading: false, error: null };
      }
      return {
        ...state,
        panels: [...state.panels, panel],
        storySummary: updatedStorySummary,
        actionSuggestions,
        isLoading: false,
        error: null,
      };
    }

    case "ADD_PANEL_GROUP": {
      const { panels: newPanels, updatedStorySummary, actionSuggestions } = action.payload;
      // Filter out any that are already in state (avoid duplicates)
      const existingIds = new Set(state.panels.map((p) => p.id));
      const uniquePanels = newPanels.filter((p) => !existingIds.has(p.id));
      if (uniquePanels.length === 0) {
        return { ...state, isLoading: false, error: null };
      }
      return {
        ...state,
        panels: [...state.panels, ...uniquePanels],
        storySummary: updatedStorySummary,
        actionSuggestions,
        isLoading: false,
        error: null,
      };
    }

    case "SET_LOADING":
      return { ...state, isLoading: action.payload };

    case "SET_ERROR":
      return { ...state, isLoading: false, error: action.payload };

    case "SET_CURRENT_CELL":
      return {
        ...state,
        currentCellId: action.payload.cellId,
        currentCellX: action.payload.cellX,
        currentCellY: action.payload.cellY,
      };

    case "SET_CELL_PANELS":
      return {
        ...state,
        panels: action.payload.panels,
        playersInCell: action.payload.playersInCell,
      };

    case "SET_KNOWN_CELLS":
      return { ...state, knownCells: action.payload };

    case "SET_PLAYERS_IN_CELL":
      return { ...state, playersInCell: action.payload };

    case "SET_WORLD_EVENTS":
      return { ...state, worldEvents: action.payload };

    case "ADD_WORLD_EVENT":
      if (state.worldEvents.some((e) => e.id === action.payload.id)) return state;
      return { ...state, worldEvents: [...state.worldEvents, action.payload] };

    case "SET_WORLD_STATE":
      return { ...state, worldState: action.payload };

    case "SET_WORLD_CHRONICLES":
      return { ...state, worldChronicles: action.payload };

    case "RESET_STORY":
      return { ...DEFAULT_STORY_STATE };

    default:
      return state;
  }
}

// ============================================================================
// CONTEXT
// ============================================================================

export interface StoryContextValue {
  state: StoryState;
  hydrate: (savedState: Partial<StoryState>) => void;
  setCharacter: (payload: { playerId: string; characterName: string; characterDescription: string; characterAnchorImage: string; panel: Panel; storySummary: string; actionSuggestions: string[] }) => void;
  addPanel: (payload: { panel: Panel; updatedStorySummary: string; actionSuggestions: string[] }) => void;
  addPanelGroup: (payload: { panels: Panel[]; updatedStorySummary: string; actionSuggestions: string[] }) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setCurrentCell: (cellId: string, cellX: number, cellY: number) => void;
  setCellPanels: (panels: Panel[], playersInCell: PlayerPresence[]) => void;
  setKnownCells: (cells: Cell[]) => void;
  setPlayersInCell: (players: PlayerPresence[]) => void;
  setWorldEvents: (events: WorldEvent[]) => void;
  addWorldEvent: (event: WorldEvent) => void;
  setWorldState: (state: WorldState | null) => void;
  setWorldChronicles: (chronicles: WorldChronicle[]) => void;
  resetStory: () => void;
}

export const StoryContext = createContext<StoryContextValue | null>(null);

// ============================================================================
// PROVIDER
// ============================================================================

export function StoryProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(storyReducer, DEFAULT_STORY_STATE);

  const hydrate = useCallback((savedState: Partial<StoryState>) => {
    dispatch({ type: "HYDRATE", payload: savedState });
  }, []);

  const setCharacter = useCallback((payload: Parameters<StoryContextValue["setCharacter"]>[0]) => {
    dispatch({ type: "SET_CHARACTER", payload });
  }, []);

  const addPanel = useCallback((payload: Parameters<StoryContextValue["addPanel"]>[0]) => {
    dispatch({ type: "ADD_PANEL", payload });
  }, []);

  const addPanelGroup = useCallback((payload: Parameters<StoryContextValue["addPanelGroup"]>[0]) => {
    dispatch({ type: "ADD_PANEL_GROUP", payload });
  }, []);

  const setLoading = useCallback((loading: boolean) => {
    dispatch({ type: "SET_LOADING", payload: loading });
  }, []);

  const setError = useCallback((error: string | null) => {
    dispatch({ type: "SET_ERROR", payload: error });
  }, []);

  const setCurrentCell = useCallback((cellId: string, cellX: number, cellY: number) => {
    dispatch({ type: "SET_CURRENT_CELL", payload: { cellId, cellX, cellY } });
  }, []);

  const setCellPanels = useCallback((panels: Panel[], playersInCell: PlayerPresence[]) => {
    dispatch({ type: "SET_CELL_PANELS", payload: { panels, playersInCell } });
  }, []);

  const setKnownCells = useCallback((cells: Cell[]) => {
    dispatch({ type: "SET_KNOWN_CELLS", payload: cells });
  }, []);

  const setPlayersInCell = useCallback((players: PlayerPresence[]) => {
    dispatch({ type: "SET_PLAYERS_IN_CELL", payload: players });
  }, []);

  const setWorldEvents = useCallback((events: WorldEvent[]) => {
    dispatch({ type: "SET_WORLD_EVENTS", payload: events });
  }, []);

  const addWorldEvent = useCallback((event: WorldEvent) => {
    dispatch({ type: "ADD_WORLD_EVENT", payload: event });
  }, []);

  const setWorldState = useCallback((worldState: WorldState | null) => {
    dispatch({ type: "SET_WORLD_STATE", payload: worldState });
  }, []);

  const setWorldChronicles = useCallback((chronicles: WorldChronicle[]) => {
    dispatch({ type: "SET_WORLD_CHRONICLES", payload: chronicles });
  }, []);

  const resetStory = useCallback(() => {
    dispatch({ type: "RESET_STORY" });
    try {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(LS_PLAYER_SESSION_KEY);
      }
    } catch { /* ignore */ }
  }, []);

  // Persist player session to localStorage whenever key fields change
  useEffect(() => {
    if (state.hasCharacter && state.playerId) {
      try {
        const session = {
          playerId: state.playerId,
          characterName: state.characterName,
          characterDescription: state.characterDescription,
          characterAnchorImage: state.characterAnchorImage,
          currentCellId: state.currentCellId,
          currentCellX: state.currentCellX,
          currentCellY: state.currentCellY,
          storySummary: state.storySummary,
          panels: state.panels,
          actionSuggestions: state.actionSuggestions,
        };
        window.localStorage.setItem(LS_PLAYER_SESSION_KEY, JSON.stringify(session));
      } catch { /* ignore */ }
    }
  }, [state.playerId, state.hasCharacter, state.characterName, state.characterDescription, state.characterAnchorImage, state.currentCellId, state.currentCellX, state.currentCellY, state.storySummary, state.panels, state.actionSuggestions]);

  const value: StoryContextValue = {
    state,
    hydrate,
    setCharacter,
    addPanel,
    addPanelGroup,
    setLoading,
    setError,
    setCurrentCell,
    setCellPanels,
    setKnownCells,
    setPlayersInCell,
    setWorldEvents,
    addWorldEvent,
    setWorldState,
    setWorldChronicles,
    resetStory,
  };

  return <StoryContext.Provider value={value}>{children}</StoryContext.Provider>;
}