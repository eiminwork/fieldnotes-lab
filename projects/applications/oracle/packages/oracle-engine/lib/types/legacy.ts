// ============================================
// LEGACY & PERMADEATH
// ============================================

export interface LegacyRecord {
  id: string;
  deceasedCharacterId: string;
  deceasedPlayerId: string;
  characterName: string;
  speciesName: string;
  realm: string;
  causeOfDeath: string;
  finalPanelId: string;
  lastWords: string | null;
  tombstoneText: string;
  graveCellId: string;              // physical grave location
  eternalFlameActive: boolean;      // paid monument upgrade
  heirloomItemIds: string[];        // items passed to the world
  legendScrollIds: string[];        // memory fragments distributed
  titles: string[];                 // displayed on grave
  achievements: string[];
  manhuaTomeId: string;             // stored in Eternal Library
  diedAt: string;
  mournedBy: string[];              // player IDs who visited the grave
  annotations: TomeAnnotation[];    // margin notes in the Eternal Library
}

export interface TomeAnnotation {
  id: string;
  authorPlayerId: string | null;    // null = Oracle
  panelId: string;
  text: string;
  visibleToAll: boolean;
  createdAt: string;
}

export interface Grave {
  id: string;
  legacyRecordId: string;
  cellId: string;
  characterName: string;
  epitaph: string;
  imageUrl: string | null;          // generated tombstone panel
  hasEternalFlame: boolean;
  offeringsCount: number;           // items/farewells left by visitors
  visitors: string[];               // player IDs
  createdAt: string;
}

export interface Heirloom {
  id: string;
  itemData: any;                    // full item object (typed as Item)
  originalOwnerCharacterId: string;
  originalOwnerName: string;
  inheritanceType: 'world_drop' | 'direct_bequest' | 'quest_reward';
  currentOwnerId: string | null;
  history: HeirloomHistoryEntry[];
}

export interface HeirloomHistoryEntry {
  ownerCharacterId: string;
  ownerName: string;
  acquiredAt: string;
  lostAt: string | null;
  notableDeed: string | null;
}

export interface DeathRitual {
  deceasedCharacterId: string;
  options: DeathOption[];
  chosenOptionId: string | null;
  expiresAt: string;
}

export interface DeathOption {
  id: string;
  type: 'retire' | 'final_quest' | 'accept';
  description: string;
  consequences: string;
}

export const DEATH_OPTIONS: DeathOption[] = [
  {
    id: 'retire',
    type: 'retire',
    description: 'Retire peacefully, becoming an NPC in the world.',
    consequences: 'Your character becomes a permanent NPC. You leave an heirloom. Your manhua is sealed.',
  },
  {
    id: 'final_quest',
    type: 'final_quest',
    description: 'Embark on one final, deadly quest. Glory or oblivion.',
    consequences: 'A mythic quest is generated. Success may extend life. Failure means permanent death.',
  },
  {
    id: 'accept',
    type: 'accept',
    description: 'Accept your fate and become legend.',
    consequences: 'A beautiful Last Panel is generated. Heirlooms distributed. Grave planted.',
  },
];