/**
 * Core type definitions for The Oracle Engine — Multiplayer Edition.
 */

// ---------------
// Speech Bubble
// ---------------
export interface SpeechBubble {
  text: string;
  x: number;
  y: number;
  width?: number;
  tailDirection?: "left" | "right" | "center";
  speaker?: string;
  style?: "speech" | "thought" | "narration";
}

// ---------------
// Comic Panel (client-side representation)
// ---------------
export interface Panel {
  id: string;
  imageUrl: string;
  narrativeText: string;
  speechBubbles: SpeechBubble[];
  createdAt: string;
  sequence: number;
  isConsistent: boolean;
  /** The player who generated this panel */
  playerId?: string;
  /** The player's display name */
  playerName?: string;
  /** The player's character anchor image URL */
  playerAnchorImage?: string;
  /** Groups panels that belong to the same action (multi-panel sequences) */
  groupId?: string;
  /** 0-based index within the group */
  groupIndex?: number;
  /** Total panels in this action's group */
  groupTotal?: number;
}

/**
 * Parse x,y coordinates from a cell ID like "M-12,5" or "G-0,0"
 */
export function parseCellCoords(id: string): { x: number; y: number } {
  const match = id.match(/^[A-Z]-?(-?\d+),(-?\d+)$/);
  if (!match) return { x: 0, y: 0 };
  return { x: parseInt(match[1], 10), y: parseInt(match[2], 10) };
}

// ---------------
// Cell (world grid location) — x/y are derived from cell ID, NOT stored in DB
// ---------------
export interface Cell {
  id: string;
  x: number;
  y: number;
  name: string;
  realm: string;
  terrain: string;
  description: string;
  imageUrl: string | null;
  canonicalImageUrl?: string | null;
  createdAt: string;
  playerCount?: number;
  panelCount?: number;
}

// ---------------
// Player (other players visible in the cell)
// ---------------
export interface PlayerPresence {
  id: string;
  name: string;
  characterAnchorUrl: string | null;
  isOnline: boolean;
  currentCellId: string | null;
}

// ---------------
// World Event (atmosphere override)
// ---------------
export interface WorldEvent {
  id: string;
  type: string;
  title: string;
  description: string;
  realm: string;
  status: string;
  isGlobal: boolean;
  affectedCellIds: string[];
  createdAt: string;
  expiresAt: string | null;
}

// ---------------
// World Chronicle (broadcastable log entry)
// ---------------
export interface WorldChronicle {
  id: string;
  type: string;
  title: string;
  description: string;
  realm: string;
  causedByCharacterId: string | null;
  panelId: string | null;
  isGlobal: boolean;
  createdAt: string;
}

// ---------------
// World State (global game time & tensions)
// ---------------
export interface WorldState {
  id: string;
  gameYear: number;
  gameMonth: number;
  gameDay: number;
  gameHour: number;
  moonPhase: string;
  season: string;
  globalTension: number;
  activeMythicEvent: string | null;
  updatedAt: string;
}

// ---------------
// LLM Response
// ---------------
export interface LLMResponse {
  narrative_text: string;
  panel_prompt: string;
  speech_bubbles: SpeechBubble[];
  action_suggestions: string[];
  updated_story_summary: string;
}

// ---------------
// Character Creation Response
// ---------------
export interface CharacterCreationResponse {
  character_name: string;
  character_description: string;
  panel_prompt: string;
  narrative_text: string;
  speech_bubbles: SpeechBubble[];
  action_suggestions: string[];
  updated_story_summary: string;
}

// ---------------
// Story State (now with cell/player context)
// ---------------
export interface StoryState {
  hasCharacter: boolean;
  /** Supabase player row ID */
  playerId: string;
  characterName: string;
  characterDescription: string;
  characterAnchorImage: string;
  /** Current cell coordinates and ID */
  currentCellId: string | null;
  currentCellX: number;
  currentCellY: number;
  /** All panels in the current cell */
  panels: Panel[];
  /** Current compressed story summary */
  storySummary: string;
  actionSuggestions: string[];
  isLoading: boolean;
  error: string | null;
  /** Players currently in the same cell */
  playersInCell: PlayerPresence[];
  /** All known cells (for Atlas map) */
  knownCells: Cell[];
  /** Active world events */
  worldEvents: WorldEvent[];
  /** World state (game time, season, tension) */
  worldState: WorldState | null;
  /** World chronicles feed */
  worldChronicles: WorldChronicle[];
  /** Character inventory items */
  inventory: { items: any[]; maxSlots: number };
  /** Currently equipped items by slot */
  equippedItems: Record<string, any>;
}

// ---------------
// Input mode
// ---------------
export type InputMode = "free-quill" | "action-wheel";

// ---------------
// API request/response types
// ---------------
export interface CharacterCreateRequest {
  concept: string;
}

export interface CharacterCreateApiResponse {
  success: boolean;
  data?: {
    playerId: string;
    characterName: string;
    characterDescription: string;
    panel: Panel;
    storySummary: string;
    actionSuggestions: string[];
    characterAnchorImage: string;
  };
  error?: string;
}

export interface StoryActionRequest {
  action: string;
  storySummary: string;
  characterAnchorImage: string;
  previousPanelImage: string;
  recentHistory: string[];
  /** Current cell coordinates for context */
  cellX: number;
  cellY: number;
  cellId: string;
  playerId: string;
  characterDescription: string;
}

export interface StoryActionApiResponse {
  success: boolean;
  data?: {
    panel: Panel;          // keep for single-panel backwards compat
    panels?: Panel[];      // multi-panel sequence
    updatedStorySummary: string;
    actionSuggestions: string[];
    isConsistent: boolean;
  };
  error?: string;
}

export interface TravelRequest {
  cellX: number;
  cellY: number;
  playerId: string;
}

export interface TravelApiResponse {
  success: boolean;
  data?: {
    cell: Cell;
    panels: Panel[];
    playersInCell: PlayerPresence[];
  };
  error?: string;
}

export interface CellsApiResponse {
  success: boolean;
  data?: {
    cells: Cell[];
  };
  error?: string;
}

export interface CellGenerateRequest {
  cellId: string;
}

export interface CellGenerateApiResponse {
  success: boolean;
  data?: {
    cell: Cell;
  };
  error?: string;
}

export interface WorldStateApiResponse {
  success: boolean;
  data?: {
    worldState: WorldState;
  };
  error?: string;
}

export interface WorldChroniclesApiResponse {
  success: boolean;
  data?: {
    chronicles: WorldChronicle[];
  };
  error?: string;
}

export interface WorldEventsApiResponse {
  success: boolean;
  data?: {
    events: WorldEvent[];
  };
  error?: string;
}