import pino from 'pino';
import type { CapabilityBundle } from '@/lib/types/character';
import { hasTokenmixKey, callTokenmixLLM } from '@/lib/tokenmix';
import { DEEPSEEK_API_URL, DEEPSEEK_MODEL } from '@/lib/constants';

/**
 * The Narrative Director resolves player actions using LOCAL logic.
 * When TOKENMIX_API_KEY is set, it uses Tokenmix for AI generation.
 * When NO key is present, it uses rich rule-based narrative generation
 * that produces context-aware outcomes without any external API calls.
 */
export interface NarrativeInput {
  character: {
    id: string;
    name: string;
    realm: string;
    speciesName: string;
    speciesDescription: string;
    innateTraits: string[];
    capabilityBundle: CapabilityBundle;
    storySummary: string;
    currentState: string[];
  };
  cell: {
    id: string;
    name: string;
    description: string;
    realm: string;
    terrain: string;
    npcs: string[];
    features: string[];
    worldTension: number;
  };
  action: string;
  recentHistory: string[];
  isCombat: boolean;
  opponents?: { name: string; capabilities: string[]; state: string[] }[];
  gameTime: { hour: number; day: number; season: string; moonPhase: string };
}

export interface NarrativeOutput {
  panelDescription: string;
  narrativeText: string;
  outcome: 'success' | 'partial_success' | 'failure' | 'dramatic' | 'neutral';
  characterChanges: {
    addedStates: string[];
    removedStates: string[];
    addedCapabilities: string[];
    storyUpdate: string;
  };
  worldChanges: {
    cellDescriptionUpdate: string | null;
    npcReactions: { npcId: string; reaction: string }[];
    eventSeeds: StoryThreadSeed[];
    tensionDelta: number;
  };
  itemChanges: {
    created: { name: string; description: string; type: string }[];
    consumed: string[];
    damaged: { itemId: string; description: string; durabilityLost: number }[];
  };
  visualPrompt: string;
  shotDirection: string;
  mood: string;
  inkCost: number;
}

export interface StoryThreadSeed {
  title: string;
  summary: string;
  tier: 'whisper' | 'thread' | 'tapestry' | 'mythic';
  targetCharacterId: string | null;
}

export interface SpeciesCreationResult {
  speciesName: string;
  speciesDescription: string;
  rarity: string;
  innateTraits: string[];
  appearanceHint: string;
  visualPrompt: string;
  starterEvent: StoryThreadSeed;
}

/**
 * Full character creation sheet — supersedes SpeciesCreationResult by also
 * carrying the rich LLM environment fields (terrain, cellName, panel prompt,
 * optional beast). Produced by generateCharacterSheet(), which absorbs the
 * old /api/character/create CREATION_SYSTEM_PROMPT so the route and the
 * OracleEngine share a single source of truth for character creation.
 */
export interface CharacterSheet {
  characterName: string;
  characterDescription: string;
  appearanceHint: string;
  speciesName: string;
  speciesDescription: string;
  rarity: string;
  innateTraits: string[];
  visualPrompt: string;
  starterEvent: StoryThreadSeed;
  panelPrompt: string;
  narrativeText: string;
  speechBubbles: Array<{ text: string; x?: number; y?: number; tailDirection?: string; speaker?: string; style?: string }>;
  actionSuggestions: string[];
  storySummary: string;
  terrain: string;
  cellName: string;
  beast?: { name: string; species: string; description: string; behaviour: string; isLegendary: boolean } | null;
}

/** Whether a DeepSeek API key is configured (preferred LLM for character creation). */
export function hasDeepSeekKey(): boolean {
  return !!process.env.DEEPSEEK_API_KEY;
}

/**
 * The system prompt that asks the LLM to output terrain + cellName + an
 * optional beast alongside the character. Moved here from the character/create
 * route so the OracleEngine and the route share one prompt.
 */
const CREATION_SYSTEM_PROMPT = `You are the Oracle Narrator, a master storyteller of Murim manhua (martial arts ink-wash comics).

A user is about to create a character. They will provide a short concept.
Your job is to expand this into a rich character and determine their starting environment.

IMPORTANT: You must assign a "terrain" and "cellName" that match the environment you describe
in panel_prompt. These flow directly into the game world database.

Valid terrain values: plains, forest, mountain, desert, swamp, water, urban, ruins, void, coastal, volcanic
The cellName should be a unique, poetic location name that fits the realm.

CRITICAL — POWER CURVE: The character is newly awakened — their power is LATENT, not manifest.
Describe them as having hidden potential, not as a master.

OPTIONALLY, you may place a beast in this starting scene. If the environment feels right for it,
add a "beast" object. The beast appears in the panel image and the player can choose to fight or
avoid it — combat is resolved narratively by the Oracle, not by stats. If you don't want a beast,
omit the field entirely.

Respond ONLY with valid JSON:
{
  "character_name": "Poetic name for the character",
  "character_description": "80-150 word vivid description",
  "panel_prompt": "60-100 word HIGHLY DETAILED image prompt for Flux AI. Describe the environment in rich detail — this is what sets the terrain.",
  "narrative_text": "20-40 word poetic opening caption",
  "speech_bubbles": [],
  "action_suggestions": ["3 poetic action options", "Include 'Fight the [beast name]' if a beast is present"],
  "updated_story_summary": "2-3 sentence summary",
  "terrain": "one of: plains|forest|mountain|desert|swamp|water|urban|ruins|void|coastal|volcanic",
  "cellName": "A unique location name matching the panel_prompt environment",
  "beast"?: {
    "name": "Name of the beast",
    "species": "Species type",
    "description": "Visual description of the beast — this is what appears in the scene",
    "behaviour": "How it behaves (e.g., 'sleeping under the waterfall', 'circling overhead hungrily', 'guarding a crystal cluster')",
    "isLegendary": false
  }
}`;

// ============================================
// REALM-THEMED ACTIONS & RESPONSES (no LLM needed)
// ============================================

const MURIM_PREFIXES = ['With a focused breath,', 'The brush of fate writes:', 'Wind stirs the bamboo as', 'Ancestors whisper:', 'Qi surges as'];
const MAGIC_PREFIXES = ['Arcane light shimmers as', 'A crystalline resonance echoes:', 'The weave of magic bends:', 'Ethereal motes dance as', 'Ancient runes glow as'];
const MODERN_PREFIXES = ['Neon light flickers as', 'The terminal hums:', 'Data streams coalesce as', 'A hacker\'s reflex:', 'Through the chrome haze,'];
const ALL_PREFIXES: Record<string, string[]> = { murim: MURIM_PREFIXES, magic: MAGIC_PREFIXES, modern: MODERN_PREFIXES };

const SHOTS = ['wide shot', 'medium shot', 'close-up', 'over-shoulder', 'bird\'s eye', 'dutch angle', 'low angle'];
const MOODS = ['serene', 'tense', 'triumphant', 'melancholic', 'mysterious', 'hopeful', 'desperate', 'neutral'];

const VERB_ANALYSIS: Record<string, { outcome: NarrativeOutput['outcome']; mood: string; tags: string[] }> = {
  look: { outcome: 'success', mood: 'mysterious', tags: ['perceptive'] },
  search: { outcome: 'success', mood: 'mysterious', tags: ['thorough'] },
  observe: { outcome: 'success', mood: 'serene', tags: ['attentive'] },
  examine: { outcome: 'success', mood: 'mysterious', tags: ['detailed'] },
  read: { outcome: 'success', mood: 'serene', tags: ['learned'] },
  listen: { outcome: 'success', mood: 'mysterious', tags: ['vigilant'] },
  meditate: { outcome: 'success', mood: 'serene', tags: ['focused', 'qi_gathering'] },
  attack: { outcome: 'dramatic', mood: 'tense', tags: ['combat', 'wounded'] },
  strike: { outcome: 'dramatic', mood: 'tense', tags: ['combat'] },
  fight: { outcome: 'dramatic', mood: 'tense', tags: ['combat'] },
  defend: { outcome: 'partial_success', mood: 'tense', tags: ['defensive'] },
  run: { outcome: 'neutral', mood: 'desperate', tags: ['fleeing'] },
  hide: { outcome: 'success', mood: 'mysterious', tags: ['hidden'] },
  talk: { outcome: 'success', mood: 'neutral', tags: ['social'] },
  speak: { outcome: 'success', mood: 'neutral', tags: ['social'] },
  ask: { outcome: 'success', mood: 'neutral', tags: ['social'] },
  help: { outcome: 'success', mood: 'hopeful', tags: ['altruistic'] },
  steal: { outcome: 'failure', mood: 'tense', tags: ['criminal', 'spotted'] },
  craft: { outcome: 'success', mood: 'serene', tags: ['artisan'] },
  create: { outcome: 'success', mood: 'triumphant', tags: ['artisan'] },
  cook: { outcome: 'success', mood: 'serene', tags: ['cooking'] },
  eat: { outcome: 'success', mood: 'serene', tags: ['sustained'] },
  drink: { outcome: 'success', mood: 'serene', tags: ['refreshed'] },
  sleep: { outcome: 'success', mood: 'serene', tags: ['rested'] },
  rest: { outcome: 'success', mood: 'serene', tags: ['rested'] },
  jump: { outcome: 'neutral', mood: 'triumphant', tags: ['acrobatic'] },
  climb: { outcome: 'success', mood: 'tense', tags: ['climbing'] },
  swim: { outcome: 'success', mood: 'serene', tags: ['swimming'] },
  open: { outcome: 'success', mood: 'mysterious', tags: ['exploring'] },
  enter: { outcome: 'success', mood: 'mysterious', tags: ['exploring'] },
  leave: { outcome: 'neutral', mood: 'neutral', tags: [] },
  use: { outcome: 'success', mood: 'neutral', tags: [] },
};

const TIME_MOODS: Record<number, string> = {
  5: 'mysterious', 6: 'serene', 7: 'hopeful', 12: 'neutral',
  18: 'melancholic', 21: 'mysterious', 23: 'tense', 0: 'desperate',
};

const SEASON_MOODS: Record<string, string> = {
  spring: 'hopeful', summer: 'triumphant', autumn: 'melancholic', winter: 'desperate',
};

export class NarrativeDirector {
  private logger: pino.Logger;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'NarrativeDirector' });
  }

  /**
   * Resolve a player action. Tries Tokenmix LLM if key is available,
   * otherwise uses rich local generation.
   */
  async resolveAction(input: NarrativeInput): Promise<NarrativeOutput> {
    // If Tokenmix key is available, try LLM first
    if (hasTokenmixKey()) {
      try {
        const response = await callTokenmixLLM(
          'You are the Oracle. Respond only in valid JSON. No markdown code blocks.',
          this.buildResolutionPrompt(input),
          { maxTokens: 1000 }
        );
        return this.parseResolutionResponse(response, input);
      } catch {
        this.logger.debug('Tokenmix LLM call failed, using local fallback');
      }
    }

    // Local generation — no API needed
    return this.resolveLocally(input);
  }

  async generateSpecies(conceptDescription: string, realm: string): Promise<SpeciesCreationResult> {
    if (hasTokenmixKey()) {
      try {
        const response = await callTokenmixLLM(
          'You are the Oracle. Respond only in valid JSON.',
          this.buildSpeciesPrompt(conceptDescription, realm),
          { maxTokens: 800 }
        );
        return JSON.parse(response);
      } catch { /* fall through */ }
    }

    // Parse concept description locally to extract meaningful traits
    const words = conceptDescription.toLowerCase().split(/\s+/);
    const hasSpirit = /spirit|ghost|phantom|echo|soul/i.test(conceptDescription);
    const hasElement = /fire|water|ink|shadow|light|wind|stone|ice|thunder/i.test(conceptDescription);
    const hasAnimal = /fox|tiger|dragon|phoenix|serpent|wolf|bird|fish|crane/i.test(conceptDescription);
    const hasHuman = /warrior|scholar|artist|monk|hacker|merchant|thief|mage/i.test(conceptDescription);
    const hasArtificial = /robot|ai|android|construct|golem|clockwork|machine|nanite/i.test(conceptDescription);

    const titles: Record<string, string[]> = {
      murim: ['Wandering', 'Forgotten', 'Jade', 'Crimson', 'Iron', 'Silent', 'Thunderous', 'Eternal', 'Azure', 'Shadow'],
      magic: ['Arcane', 'Luminous', 'Celestial', 'Runebound', 'Astral', 'Prismatic', 'Enchanted', 'Mythic', 'Stellar', 'Woven'],
      modern: ['Neon', 'Chrome', 'Digital', 'Quantum', 'Phantom', 'Ghost', 'Pulse', 'Void', 'Cipher', 'Static'],
    };

    const nouns: Record<string, string[]> = {
      murim: ['Cultivator', 'Sword Saint', 'Sage', 'Blade', 'Monk', 'Wanderer', 'Disciple', 'Master', 'Hermit', 'Phoenix'],
      magic: ['Mage', 'Sorcerer', 'Enchanter', 'Conjurer', 'Elemental', 'Dragonkin', 'Familiar', 'Archon', 'Sprite', 'Weaver'],
      modern: ['Runner', 'Hacker', 'Operative', 'Ghost', 'Decker', 'Rigger', 'Samurai', 'Agent', 'Cipher', 'Technomancer'],
    };

    const realmT = titles[realm] || titles.murim;
    const realmN = nouns[realm] || nouns.murim;
    const pickRarity = () => {
      const r = Math.random();
      if (r < 0.02) return 'mythic';
      if (r < 0.10) return 'epic';
      if (r < 0.30) return 'rare';
      if (r < 0.60) return 'uncommon';
      return 'common';
    };

    let speciesName = `${realmT[Math.floor(Math.random() * realmT.length)]} ${realmN[Math.floor(Math.random() * realmN.length)]}`;
    let innateTraits = ['adaptable nature'];
    let appearanceHint = 'A mysterious figure';
    let speciesDescription = '';

    if (hasSpirit) {
      speciesName = `Echoing ${speciesName}`;
      innateTraits = ['incorporeal presence', 'whispers of the past', 'ethereal perception'];
      appearanceHint = 'A translucent spectral form that flickers like candlelight';
      speciesDescription = `A spectral remnant of something ancient and forgotten, ${speciesName} drifts between worlds. Their form shimmers in and out of visibility, carrying the weight of ages in their hollow gaze.`;
    } else if (hasArtificial) {
      innateTraits = ['mechanical precision', 'integrated systems', 'data processing'];
      appearanceHint = 'Chrome and composite surfaces reflect ambient light';
      speciesDescription = `A synthetic being born from ${hasElement ? 'elemental circuits' : 'forgotten code'}, ${speciesName} navigates the world with cold logic and hidden purpose. Their surface tells a story of creation and abandonment.`;
    } else if (hasAnimal) {
      innateTraits = ['bestial instinct', 'heightened senses', 'primal connection'];
      appearanceHint = 'Part humanoid, part beast, with striking animalistic features';
      speciesDescription = `Neither fully human nor fully beast, ${speciesName} carries the blood of ancient creatures. Their ${hasElement ? 'elemental' : 'wild'} nature makes them a bridge between civilization and the primal world.`;
    } else if (hasHuman) {
      innateTraits = ['human tenacity', 'cultural wisdom', 'skilled hands'];
      appearanceHint = 'A determined humanoid figure with marks of their trade';
      speciesDescription = `A ${conceptDescription.includes('old') || conceptDescription.includes('ancient') ? 'veteran' : 'rising'} ${speciesName.split(' ').pop()}, shaped by years in the ${realm} realm. Their story is written in scars and calluses.`;
    } else {
      innateTraits = ['mysterious origin', 'untapped potential', 'adaptable nature'];
      appearanceHint = `A unique being formed from the ${realm === 'murim' ? 'ink-wash mists' : realm === 'magic' ? 'crystalline aether' : 'digital void'}`;
      speciesDescription = `Born of the ${realm} realm's deepest mysteries, ${speciesName} is a true enigma. No two of their kind exist — each is a singular expression of the realm's will.`;
    }

    const realmDesc: Record<string, string> = {
      murim: `A master of the ink-wash arts, moving with the grace of a brush stroke across silk.`,
      magic: `A wielder of luminous energies, their presence makes crystal formations hum in resonance.`,
      modern: `A denizen of the neon sprawl, their silhouette cuts through holographic haze.`,
    };

    return {
      speciesName,
      speciesDescription: speciesDescription || `${speciesName}: ${realmDesc[realm] || 'A unique being of the multiverse.'}`,
      rarity: pickRarity(),
      innateTraits,
      appearanceHint,
      visualPrompt: `${appearanceHint}, ${realm} manhua style, ${realm === 'murim' ? 'ink wash, bold brushwork' : realm === 'magic' ? 'watercolor, luminous glow' : 'neon noir, sharp vector lines'}, solo character portrait`,
      starterEvent: {
        title: hasSpirit ? 'The Echo Awakens' : 'The First Brushstroke',
        summary: hasSpirit
          ? `A faded memory stirs. ${speciesName} opens their ghostly eyes to find themselves in the ${realm} realm, with a whisper from the past lingering in the air.`
          : `${speciesName} takes their first breath in the ${realm} realm. Something stirs nearby — the first thread of destiny.`,
        tier: 'whisper',
        targetCharacterId: null,
      },
    };
  }

  /**
   * Generate a full character creation sheet. Absorbs the old
   * /api/character/create CREATION_SYSTEM_PROMPT so the route and the
   * OracleEngine share one LLM call.
   *
   * Provider preference: DeepSeek (if DEEPSEEK_API_KEY) → Tokenmix LLM →
   * local rule-based generation. Never hard-fails.
   */
  async generateCharacterSheet(conceptDescription: string, realm: string): Promise<CharacterSheet> {
    const userPrompt = `Create a character for the ${realm} realm based on: "${conceptDescription}"`;

    // 1. DeepSeek (preferred for character creation)
    if (hasDeepSeekKey()) {
      try {
        const raw = await this.callDeepSeek(CREATION_SYSTEM_PROMPT, userPrompt);
        if (raw) return await this.parseSheetResponse(raw, conceptDescription, realm);
      } catch {
        this.logger.debug('DeepSeek call failed, trying next provider');
      }
    }

    // 2. Tokenmix LLM fallback
    if (hasTokenmixKey()) {
      try {
        const raw = await callTokenmixLLM(CREATION_SYSTEM_PROMPT, userPrompt, { maxTokens: 1500, temperature: 0.8 });
        return await this.parseSheetResponse(raw, conceptDescription, realm);
      } catch { /* fall through */ }
    }

    // 3. Local rule-based sheet (reuses generateSpecies + derives environment)
    return this.localCharacterSheet(conceptDescription, realm);
  }

  /** Call DeepSeek chat-completions and return the message content (or null). */
  private async callDeepSeek(systemPrompt: string, userPrompt: string): Promise<string | null> {
    const key = process.env.DEEPSEEK_API_KEY!;
    const res = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: DEEPSEEK_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.8,
        max_tokens: 1500,
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.choices?.[0]?.message?.content ?? null;
  }

  /** Map the LLM JSON response into a CharacterSheet, deriving species fields. */
  private async parseSheetResponse(rawResponse: string, concept: string, realm: string): Promise<CharacterSheet> {
    let data: any;
    try {
      let cleaned = rawResponse.trim();
      if (cleaned.startsWith('```')) cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
      data = JSON.parse(cleaned);
    } catch {
      const match = rawResponse.match(/\{[\s\S]*\}/);
      if (!match) return this.localCharacterSheet(concept, realm);
      try { data = JSON.parse(match[0]); } catch { return this.localCharacterSheet(concept, realm); }
    }

    const characterName = data.character_name || 'The Nameless Wanderer';
    const characterDescription = data.character_description || '';
    const panelPrompt = data.panel_prompt || characterDescription;
    const narrativeText = data.narrative_text || `${characterName} begins their journey in the ${realm} realm.`;
    const terrain = data.terrain || this.deriveTerrain(concept);
    const cellName = data.cellName || data.cell_name || `${realm.charAt(0).toUpperCase() + realm.slice(1)} Threshold`;
    const innateTraits = (data.innate_traits && Array.isArray(data.innate_traits))
      ? data.innate_traits
      : ['latent potential', 'awakening spirit'];

    const beast = data.beast && data.beast.name
      ? {
          name: data.beast.name,
          species: data.beast.species || 'Unknown Creature',
          description: data.beast.description || '',
          behaviour: data.beast.behaviour || 'Roaming the area',
          isLegendary: !!data.beast.isLegendary,
        }
      : null;

    return {
      characterName,
      characterDescription,
      appearanceHint: characterDescription || `A mysterious figure of the ${realm} realm`,
      speciesName: characterName,
      speciesDescription: characterDescription || `A newly awakened being in the ${realm} realm.`,
      rarity: data.rarity || 'common',
      innateTraits,
      visualPrompt: panelPrompt,
      starterEvent: {
        title: 'The First Brushstroke',
        summary: narrativeText,
        tier: 'whisper',
        targetCharacterId: null,
      },
      panelPrompt,
      narrativeText,
      speechBubbles: Array.isArray(data.speech_bubbles) ? data.speech_bubbles : [],
      actionSuggestions: Array.isArray(data.action_suggestions) && data.action_suggestions.length
        ? data.action_suggestions
        : ['Observe the surroundings', 'Meditate quietly', 'Explore the path ahead'],
      storySummary: data.updated_story_summary || `${characterName} begins their journey in the ${realm} realm.`,
      terrain,
      cellName,
      beast,
    };
  }

  /** Derive a terrain keyword from the concept text (used when the LLM omits it). */
  private deriveTerrain(concept: string): string {
    const c = concept.toLowerCase();
    if (/forest|tree|bamboo|grove|wood/.test(c)) return 'forest';
    if (/mountain|peak|cliff|summit/.test(c)) return 'mountain';
    if (/desert|sand|dune/.test(c)) return 'desert';
    if (/swamp|bog|marsh/.test(c)) return 'swamp';
    if (/water|river|lake|sea|ocean/.test(c)) return 'water';
    if (/city|street|neon|urban|building/.test(c)) return 'urban';
    if (/ruin|ancient|crumble|abandoned/.test(c)) return 'ruins';
    if (/volcano|lava|fire|ember/.test(c)) return 'volcanic';
    if (/void|abyss|dark|shadow/.test(c)) return 'void';
    if (/coast|beach|shore/.test(c)) return 'coastal';
    return 'plains';
  }

  /** Local rule-based CharacterSheet when no LLM is available. Reuses generateSpecies. */
  private async localCharacterSheet(concept: string, realm: string): Promise<CharacterSheet> {
    const species = await this.generateSpecies(concept, realm);
    const terrain = this.deriveTerrain(concept);
    const cellName = realm === 'murim' ? 'Misty Bamboo Peak' : realm === 'magic' ? 'Crystal Glade' : 'Neon District Alpha';
    return {
      characterName: species.speciesName,
      characterDescription: species.speciesDescription,
      appearanceHint: species.appearanceHint,
      speciesName: species.speciesName,
      speciesDescription: species.speciesDescription,
      rarity: species.rarity,
      innateTraits: species.innateTraits,
      visualPrompt: species.visualPrompt,
      starterEvent: species.starterEvent,
      panelPrompt: species.visualPrompt,
      narrativeText: species.starterEvent.summary,
      speechBubbles: [],
      actionSuggestions: ['Observe the surroundings', 'Meditate quietly', 'Explore the path ahead'],
      storySummary: `${species.speciesName} begins their journey in the ${realm} realm.`,
      terrain,
      cellName,
      beast: null,
    };
  }

  async generateNPC(cellName: string, realm: string, role: string): Promise<{
    name: string;
    personalitySeed: string;
    backstory: string;
    visualPrompt: string;
  }> {
    if (hasTokenmixKey()) {
      try {
        const response = await callTokenmixLLM(
          'You are the Oracle. Respond only in valid JSON.',
          `Create a unique NPC for the ${realm} realm in "${cellName}". Role: ${role}. Output JSON: {"name":"...","personalitySeed":"...","backstory":"...","visualPrompt":"..."}`,
          { maxTokens: 300 }
        );
        return JSON.parse(response);
      } catch { /* fall through */ }
    }

    const names: Record<string, string[]> = {
      murim: ['Old Shen', 'Mei Lin', 'Master Kuang', 'Xiao Feng', 'Lady Bai', 'Iron Zhou'],
      magic: ['Elowen', 'Thaddeus', 'Lyra Moonshadow', 'Orin Starweave', 'Nyx', 'Sylas'],
      modern: ['Kai-7', 'Rust', 'Null Byte', 'Circuit', 'Ember', 'Glitch'],
    };
    const nameList = names[realm] || names.murim;

    return {
      name: `${nameList[Math.floor(Math.random() * nameList.length)]} the ${role.charAt(0).toUpperCase() + role.slice(1)}`,
      personalitySeed: `${Math.random() > 0.5 ? 'warm' : 'reserved'} and ${Math.random() > 0.5 ? 'observant' : 'curious'}`,
      backstory: `A long-time resident of ${cellName}, known for their ${Math.random() > 0.5 ? 'wisdom' : 'secrets'}. They have seen much pass through this place.`,
      visualPrompt: `NPC portrait, ${role} of ${realm} realm, ${realm === 'murim' ? 'ink wash' : realm === 'magic' ? 'watercolor' : 'neon vector'} style`,
    };
  }

  async generateActionWheel(character: any, cellDescription: string): Promise<string[]> {
    if (hasTokenmixKey()) {
      try {
        const response = await callTokenmixLLM(
          'You are the Oracle. Generate poetic actions.',
          `Character ${character.name} (${character.realm}) is in: ${cellDescription}. Generate 4-6 poetic actions. JSON array: ["action 1", ...]`,
          { maxTokens: 200 }
        );
        return JSON.parse(response.replace(/```json\n?|\n?```/g, '').trim());
      } catch { /* fall through */ }
    }

    const realm = character.realm || 'murim';
    const actions: Record<string, string[]> = {
      murim: [
        'Observe the mists curling through ancient bamboo',
        'Meditate on the flow of Qi around this place',
        'Search the scrolls for hidden knowledge',
        'Practice the brush-stroke techniques of old masters',
        'Speak with the wanderers who pass through',
        'Listen to the whispers of ancestors on the wind',
      ],
      magic: [
        'Sense the arcane currents flowing through crystal veins',
        'Trace the runic inscriptions with a glowing fingertip',
        'Consult the luminous grimoire for forgotten spells',
        'Gaze into the prismatic pool for visions of elsewhere',
        'Weave a simple cantrip into the ambient mana',
        'Commune with the elemental spirits of this place',
      ],
      modern: [
        'Scan the neon-lit alley for digital signatures',
        'Interface with the nearest data terminal',
        'Analyze the holographic projections for hidden layers',
        'Navigate the rain-slicked streets with practiced caution',
        'Pulse a recognition signal into the local net',
        'Survey the megastructure skyline for vantage points',
      ],
    };
    const pool = actions[realm] || actions.murim;
    return pool.sort(() => Math.random() - 0.5).slice(0, 5);
  }

  // ============================================
  // PRIVATE: LOCAL ACTION RESOLUTION (no LLM)
  // ============================================

  private resolveLocally(input: NarrativeInput): NarrativeOutput {
    const action = input.action.toLowerCase().trim();
    const realm = input.character.realm || 'murim';
    const prefixes = ALL_PREFIXES[realm] || MURIM_PREFIXES;
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];

    // Find the main verb
    let matchedVerb: string | null = null;
    for (const verb of Object.keys(VERB_ANALYSIS)) {
      if (action.startsWith(verb) || action.includes(` ${verb} `) || action.includes(` ${verb}.`)) {
        matchedVerb = verb;
        break;
      }
    }

    const analysis = matchedVerb ? VERB_ANALYSIS[matchedVerb] : { outcome: 'neutral' as NarrativeOutput['outcome'], mood: 'mysterious', tags: [] };

    // Narrative text
    const narrativeText = matchedVerb
      ? `${prefix} ${input.character.name} ${input.action}.`
      : `${prefix} ${input.character.name} attempts to act: ${input.action}.`;

    const outcome = input.isCombat ? 'dramatic' : analysis.outcome;
    const shot = SHOTS[Math.floor(Math.random() * SHOTS.length)];
    const timeMood = TIME_MOODS[input.gameTime.hour] || MOODS[Math.floor(Math.random() * MOODS.length)];
    const seasonMood = SEASON_MOODS[input.gameTime.season] || MOODS[Math.floor(Math.random() * MOODS.length)];
    const mood = input.isCombat ? 'tense' : (analysis.mood || [timeMood, seasonMood][Math.floor(Math.random() * 2)]);

    // Visual prompt — uses realm-specific webtoon style
    const REALM_ART: Record<string, string> = {
      murim: 'manhua style, ink wash painting, bold brush strokes, sumi-e texture, dynamic action lines, high contrast, deep blacks',
      magic: 'manhwa style, luminous watercolor, crystalline glow, mana trails, ethereal lighting, prismatic particles, soft gradients, vibrant spectral colors',
      modern: 'webtoon style, neon noir, sharp vector lines, cyberpunk atmosphere, rain-slicked streets, holographic highlights, chrome reflections',
    };
    const realmArtStyle = REALM_ART[realm] || REALM_ART.murim;

    const visualPrompt = `${realmArtStyle} style manhua panel, ${input.character.name} ${input.action}, in ${input.cell.name}, ${input.gameTime.season} ${input.gameTime.hour < 12 ? 'morning' : input.gameTime.hour < 18 ? 'afternoon' : 'night'}, ${input.cell.terrain} terrain, ${shot}, ${mood} mood`;

    // Panel description (for alt text / accessibility)
    const panelDescription = `Panel: ${input.character.name}, a ${input.character.speciesName}, ${input.action}. Location: ${input.cell.name} in the ${realm} realm. ${input.gameTime.season}, Hour ${input.gameTime.hour}. ${shot} composition. ${mood} atmosphere.`;

    // Character changes based on tags
    const addedStates: string[] = [];
    const removedStates: string[] = [];
    const addedCapabilities: string[] = [];

    for (const tag of analysis.tags) {
      if (tag === 'combat') addedStates.push('combat_engaged');
      if (tag === 'wounded') addedStates.push('lightly_wounded');
      if (tag === 'focused') addedStates.push('focused');
      if (tag === 'perceptive' && Math.random() > 0.7) addedCapabilities.push('Sharpened perception from careful observation');
      if (tag === 'rested') removedStates.push('exhausted');
      if (tag === 'exhausted') addedStates.push('exhausted');
      if (tag === 'spotted') addedStates.push('noticed');
    }

    const storyUpdate = `${input.character.name} ${input.action} at ${input.cell.name}.`;

    const cellUpdates: Record<string, string | null> = {};
    if (action.includes('destroy') || action.includes('break')) {
      cellUpdates[input.cell.id] = `Signs of ${input.character.name}'s destructive passage linger`;
    }
    if (action.includes('build') || action.includes('repair')) {
      cellUpdates[input.cell.id] = `${input.character.name}'s handiwork is visible here`;
    }

    return {
      panelDescription,
      narrativeText,
      outcome,
      characterChanges: {
        addedStates,
        removedStates,
        addedCapabilities,
        storyUpdate,
      },
      worldChanges: {
        cellDescriptionUpdate: Object.values(cellUpdates)[0] || null,
        npcReactions: [],
        eventSeeds: [],
        tensionDelta: input.isCombat ? 2 : 0,
      },
      itemChanges: { created: [], consumed: [], damaged: [] },
      visualPrompt,
      shotDirection: shot,
      mood,
      inkCost: input.isCombat ? 2 : 1,
    };
  }

  private buildResolutionPrompt(input: NarrativeInput): string {
    return `Resolve this player action in a living manhua multiverse.
Character: ${input.character.name} (${input.character.speciesName}, ${input.character.realm})
Location: ${input.cell.name} — ${input.cell.description}
Action: "${input.action}"

Output ONLY valid JSON (no markdown):
{
  "panelDescription": "scene desc 50-100 words",
  "narrativeText": "story text 20-60 words",
  "outcome": "success|partial_success|failure|dramatic|neutral",
  "characterChanges": {"addedStates":[],"removedStates":[],"addedCapabilities":[],"storyUpdate":""},
  "worldChanges": {"cellDescriptionUpdate":null,"npcReactions":[],"eventSeeds":[],"tensionDelta":0},
  "itemChanges": {"created":[],"consumed":[],"damaged":[]},
  "visualPrompt": "realm art style + scene 30-60 words",
  "shotDirection": "wide shot|medium shot|close-up|...",
  "mood": "serene|tense|triumphant|melancholic|mysterious|...",
  "inkCost": 1-3
}`;
  }

  private buildSpeciesPrompt(concept: string, realm: string): string {
    return `Create a unique species for the ${realm} realm. Concept: "${concept}". Output JSON: {"speciesName":"...","speciesDescription":"...","rarity":"common|uncommon|rare|epic|mythic","innateTraits":["..."],"appearanceHint":"...","visualPrompt":"...","starterEvent":{"title":"...","summary":"...","tier":"whisper|thread","targetCharacterId":null}}`;
  }

  private parseResolutionResponse(rawResponse: string, input: NarrativeInput): NarrativeOutput {
    try {
      const cleaned = rawResponse.replace(/```json\n?|\n?```/g, '').trim();
      const parsed = JSON.parse(cleaned);
      return {
        panelDescription: parsed.panelDescription || input.action,
        narrativeText: parsed.narrativeText || 'Something happens...',
        outcome: parsed.outcome || 'neutral',
        characterChanges: parsed.characterChanges || { addedStates: [], removedStates: [], addedCapabilities: [], storyUpdate: '' },
        worldChanges: parsed.worldChanges || { cellDescriptionUpdate: null, npcReactions: [], eventSeeds: [], tensionDelta: 0 },
        itemChanges: parsed.itemChanges || { created: [], consumed: [], damaged: [] },
        visualPrompt: parsed.visualPrompt || `${input.cell.realm} manhua panel, ${input.action}`,
        shotDirection: parsed.shotDirection || 'medium shot',
        mood: parsed.mood || 'neutral',
        inkCost: Math.min(Math.max(parsed.inkCost || 1, 1), 3),
      };
    } catch {
      return this.resolveLocally(input);
    }
  }

  private simplifyBundle(bundle: CapabilityBundle): string {
    const allArts = [
      ...(bundle.innateArts || []).map((a: any) => a.name),
      ...(bundle.personalArts || []).map((a: any) => a.name),
    ];
    return allArts.join(', ') || 'basic actions';
  }
}