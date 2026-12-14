// ============================================
// WEBSOCKET EVENT TYPES
// ============================================

import type { Character } from './character';
import type { HexCell } from './cell';
import type { CombatIntent, CombatResponse, CombatSynthesis } from './combat';
import type { OracleEvent } from './event';
import type { TowerAnnouncement } from './world';
import type { PartyInvite, MentorRequest } from './companion';
import type { Item } from './item';
import type { PlayerActionPayload } from './player';

// ============================================
// CLIENT -> SERVER EVENTS
// ============================================

export interface ClientToServerEvents {
  // Player actions
  player_action: (data: PlayerActionPayload) => void;
  
  // Combat
  combat_intent: (data: CombatIntentPayload) => void;
  combat_response: (data: CombatResponsePayload) => void;
  
  // Movement
  move_to_cell: (data: MoveToCellPayload) => void;
  enter_tower: (data: EnterTowerPayload) => void;
  
  // Social
  send_chat: (data: ChatMessagePayload) => void;
  send_whisper: (data: WhisperPayload) => void;
  party_invite: (data: PartyInvitePayload) => void;
  party_respond: (data: PartyResponsePayload) => void;
  mentor_request: (data: MentorRequestPayload) => void;
  
  // Connection
  join_cell: (data: JoinCellPayload) => void;
  leave_cell: (data: LeaveCellPayload) => void;
}

// PlayerActionPayload already defined in player.ts
export interface CombatIntentPayload {
  characterId: string;
  cellId: string;
  mode: 'duel' | 'ambush' | 'pve' | 'raid';
  actionDescription: string;
  targetPlayerIds: string[];
  targetCreatureIds: string[];
  sessionToken: string;
}

export interface CombatResponsePayload {
  intentId: string;
  characterId: string;
  actionDescription: string;
  sessionToken: string;
}

export interface MoveToCellPayload {
  characterId: string;
  fromCellId: string;
  toCellId: string;
  sessionToken: string;
}

export interface EnterTowerPayload {
  characterId: string;
  floor: string;
  sessionToken: string;
}

export interface ChatMessagePayload {
  characterId: string;
  channel: 'local' | 'party' | 'faction' | 'tower';
  message: string;
  isEmote: boolean;
}

export interface WhisperPayload {
  fromCharacterId: string;
  toCharacterId: string;
  message: string;
}

export interface PartyInvitePayload {
  fromCharacterId: string;
  toCharacterId: string;
  sessionToken: string;
}

export interface PartyResponsePayload {
  inviteId: string;
  characterId: string;
  accepted: boolean;
  sessionToken: string;
}

export interface MentorRequestPayload {
  fromCharacterId: string;
  toCharacterId: string;
  message: string;
  sessionToken: string;
}

export interface JoinCellPayload {
  characterId: string;
  cellId: string;
  sessionToken: string;
}

export interface LeaveCellPayload {
  characterId: string;
  cellId: string;
  sessionToken: string;
}

// ============================================
// SERVER -> CLIENT EVENTS
// ============================================

export interface ServerToClientEvents {
  // Scene scroll (panels)
  new_panel: (data: NewPanelEvent) => void;
  panel_sequence: (data: PanelSequenceEvent) => void;
  
  // Character updates
  character_updated: (data: CharacterUpdateEvent) => void;
  bundle_changed: (data: BundleChangeEvent) => void;
  
  // Combat
  combat_intent_received: (data: CombatIntentAlert) => void;
  combat_resolution: (data: CombatResolutionEvent) => void;
  combat_invite: (data: CombatInviteEvent) => void;
  
  // World
  cell_updated: (data: CellUpdateEvent) => void;
  player_entered_cell: (data: PlayerCellEvent) => void;
  player_left_cell: (data: PlayerCellEvent) => void;
  
  // Social
  chat_message: (data: ChatMessageEvent) => void;
  whisper_received: (data: WhisperEvent) => void;
  party_updated: (data: PartyUpdateEvent) => void;
  
  // Events
  event_seeded: (data: EventSeededEvent) => void;
  world_announcement: (data: WorldAnnouncementEvent) => void;
  election_started: (data: ElectionEvent) => void;
  
  // Inventory
  item_acquired: (data: ItemAcquiredEvent) => void;
  item_lost: (data: ItemLostEvent) => void;
  
  // System
  ink_drops_changed: (data: InkDropsEvent) => void;
  error: (data: ErrorEvent) => void;
  connection_ack: (data: ConnectionAckEvent) => void;
}

export interface NewPanelEvent {
  panel: any;
  cellId: string;
}

export interface PanelSequenceEvent {
  panels: any[];
  cellId: string;
}

export interface CharacterUpdateEvent {
  character: Partial<Character>;
}

export interface BundleChangeEvent {
  characterId: string;
  addedCapabilities: string[];
  removedCapabilities: string[];
  addedStates: string[];
  removedStates: string[];
}

export interface CombatIntentAlert {
  intent: CombatIntent;
  aggressorName: string;
  responseWindowSeconds: number;
}

export interface CombatResolutionEvent {
  sessionId: string;
  synthesis: CombatSynthesis;
  panel: any;
}

export interface CombatInviteEvent {
  fromCharacterId: string;
  fromCharacterName: string;
  duelRequest: boolean;
}

export interface CellUpdateEvent {
  cell: Partial<HexCell>;
  cellId: string;
}

export interface PlayerCellEvent {
  characterId: string;
  characterName: string;
  cellId: string;
  realm: string;
}

export interface ChatMessageEvent {
  characterId: string;
  characterName: string;
  channel: string;
  message: string;
  isEmote: boolean;
  timestamp: string;
}

export interface WhisperEvent {
  fromCharacterId: string;
  fromCharacterName: string;
  message: string;
  timestamp: string;
}

export interface PartyUpdateEvent {
  party: any; // Party type
  updateType: 'created' | 'disbanded' | 'member_joined' | 'member_left';
}

export interface EventSeededEvent {
  event: OracleEvent;
  forCharacterId: string | null;
}
export interface WorldAnnouncementEvent {
  announcement: TowerAnnouncement;
}

export interface ElectionEvent {
  eventId: string;
  title: string;
  options: { id: string; description: string }[];
  votingEndsAt: string;
}

export interface ItemAcquiredEvent {
  item: Item;
  characterId: string;
  source: string;                   // "gather", "craft", "quest", "trade"
}

export interface ItemLostEvent {
  itemId: string;
  itemName: string;
  characterId: string;
  reason: string;                   // "consumed", "destroyed", "traded"
}

export interface InkDropsEvent {
  characterId: string;
  previousBalance: number;
  newBalance: number;
  change: number;
  reason: string;
}

export interface ErrorEvent {
  code: string;
  message: string;
  details?: any;
}

export interface ConnectionAckEvent {
  playerId: string;
  activeCharacterId: string | null;
  serverTime: string;
}