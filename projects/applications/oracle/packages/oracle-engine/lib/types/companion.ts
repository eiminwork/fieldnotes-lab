// ============================================
// COMPANIONS, PETS & DISCIPLES
// ============================================

export type CompanionType = 'tamed_beast' | 'befriended_npc' | 'summoned_spirit' | 'inherited' | 'construct';
export type BondType = 'master_disciple' | 'sworn_sibling' | 'companion' | 'none';

export interface Companion {
  id: string;
  ownerCharacterId: string;
  name: string;
  type: CompanionType;
  species: string;
  description: string;
  visualAnchorUrl: string | null;
  capabilityBundle: string[];       // mini bundle of companion actions
  evolutionStage: number;
  evolutionPotential: string[];     // possible evolution paths descriptions
  loyalty: number;                  // 0-100
  bondLevel: number;                // 0-100, affects combat synergy
  isPresent: boolean;               // summoned/active
  createdAt: string;
}

export interface DiscipleRelationship {
  id: string;
  masterCharacterId: string;
  discipleCharacterId: string;      // can be player or NPC ID
  discipleType: 'player' | 'npc';
  teachingsTransferred: string[];   // capability entry IDs taught
  bondLevel: number;
  startedAt: string;
}

export interface SwornSiblingBond {
  id: string;
  characterAId: string;
  characterBId: string;
  sharedTitle: string;              // "Sworn Siblings of the Crimson Dawn"
  visualMotifDescription: string;   // shown in panels when together
  formedAt: string;
}

export interface Party {
  id: string;
  leaderCharacterId: string;
  members: PartyMember[];
  name: string | null;
  isRaidGroup: boolean;
  createdAt: string;
}

export interface PartyMember {
  characterId: string;
  role: 'leader' | 'member';
  joinedAt: string;
}

export interface SocialConnection {
  userId: string;
  friendIds: string[];
  blockedIds: string[];
  partyInvites: PartyInvite[];
  mentorRequests: MentorRequest[];
}

export interface PartyInvite {
  id: string;
  fromCharacterId: string;
  partyId: string;
  status: 'pending' | 'accepted' | 'declined';
  sentAt: string;
}

export interface MentorRequest {
  id: string;
  fromCharacterId: string;
  toCharacterId: string;
  message: string;
  status: 'pending' | 'accepted' | 'declined';
  sentAt: string;
}