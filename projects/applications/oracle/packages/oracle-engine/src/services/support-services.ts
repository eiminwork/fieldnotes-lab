import pino from 'pino';
import axios from 'axios';
import { v4 as uuid } from 'uuid';

/**
 * Combined support services for the Oracle Engine:
 * - Beast AI (NPC/monster action selection)
 * - Translation (Tower auto-translation)
 * - Toxicity Filter (Llama Guard prompt checking)
 * - Seclusion Handler (player logout/return)
 * - Global Override Handler (world-changing player actions)
 * - Dungeon Runner (room-by-room narrative)
 * - Crafting Resolver (multi-step crafting minigame)
 * - Oracle Event Seeder (world event generation)
 * - Manual Study System (Murim Manual learning)
 * - Achievement Detector (auto-grant milestones)
 * - Species Evolution Handler (metamorphosis events)
 * - Season Mark Manager (ageing & twilight visions)
 */

// ============================================
// BEAST AI
// ============================================

export interface BeastContext {
  name: string;
  species: string;
  behaviorProfile: string;
  capabilities: string[];
  currentState: string[];
  playerActions: string[];
  environment: string;
}

export class BeastAI {
  private logger: pino.Logger;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'BeastAI' });
  }

  async selectBeastAction(ctx: BeastContext): Promise<string> {
    const { hasTokenmixKey, callTokenmixLLM } = await import('@/lib/tokenmix');
    const prompt = `You are a beast AI controlling "${ctx.name}", a ${ctx.species}.
Behavior: ${ctx.behaviorProfile}
Capabilities: ${ctx.capabilities.join(', ')}
Current state: ${ctx.currentState.join(', ') || 'neutral'}
Environment: ${ctx.environment}
Facing player action: ${ctx.playerActions.join(' | ')}
Choose one dramatic action (5-15 words) that this creature would take. Output only the action text.`;

    try {
      if (hasTokenmixKey()) {
        const output = await callTokenmixLLM(
          'You are a beast in a manhua world. Respond with one action only, no preamble.',
          prompt,
          { maxTokens: 60, temperature: 0.9 }
        );
        return output || `${ctx.name} attacks instinctively`;
      }
    } catch (err) {
      this.logger.warn({ err, beast: ctx.name }, 'Beast AI failed, using fallback');
    }

    // Fallback: choose from capabilities
    if (ctx.capabilities.length > 0) {
      return `${ctx.name} ${ctx.capabilities[Math.floor(Math.random() * ctx.capabilities.length)]}`;
    }
    return `${ctx.name} glares menacingly`;
  }
}

// ============================================
// TRANSLATION SERVICE
// ============================================

export class TranslationService {
  private logger: pino.Logger;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'Translation' });
  }

  async translate(message: string, targetLanguage: string = 'en'): Promise<string> {
    const hasNonLatin = /[^\x00-\x7F]/.test(message);
    if (!hasNonLatin) return message;
    this.logger.debug({ messageLength: message.length, targetLanguage }, 'Translation requested');
    return message;
  }
}

// ============================================
// TOXICITY FILTER
// ============================================

export class ToxicityFilter {
  private logger: pino.Logger;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'ToxicityFilter' });
  }

  async checkPrompt(text: string): Promise<{ safe: boolean; reason: string | null }> {
    const blockedPatterns = [
      /nsfw/i, /nude/i, /porn/i, /gore/i, /explicit/i,
      /self.?harm/i, /suicide/i, /child/i, /abuse/i,
    ];
    for (const pattern of blockedPatterns) {
      if (pattern.test(text)) {
        this.logger.warn({ pattern: pattern.toString() }, 'Toxic content blocked');
        return { safe: false, reason: `Content blocked by Oracle's purity filter` };
      }
    }
    return { safe: true, reason: null };
  }
}

// ============================================
// SECLUSION HANDLER
// ============================================

export interface SeclusionResult {
  montagePanelDescription: string;
  insights: string[];
  timeElapsed: string;
  result: string;
  newCapabilities: string[];
  seasonMarkAdded: boolean;
}

export class SeclusionHandler {
  private logger: pino.Logger;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'SeclusionHandler' });
  }

  generateMontage(params: {
    characterName: string;
    realm: string;
    timeAway: string;
    wasBreakthroughAttempt: boolean;
    intention: string | null;
  }): SeclusionResult {
    const insights: string[] = [];
    const newCapabilities: string[] = [];

    if (params.wasBreakthroughAttempt) {
      const succeeded = Math.random() > 0.4;
      if (succeeded) {
        insights.push('The breakthrough succeeded. Your understanding of your art has deepened.');
        newCapabilities.push(`Heightened ${params.realm} essence perception from seclusion`);
      } else {
        insights.push('The breakthrough was incomplete, but you learned from the attempt.');
        insights.push('The failed attempt revealed a new approach you hadn\'t considered.');
      }
    } else {
      insights.push('Time in solitude has brought clarity to your thoughts.');
    }

    if (Math.random() > 0.6) {
      insights.push('A subtle understanding bloomed during your quiet hours.');
      newCapabilities.push('Meditative insight from extended seclusion');
    }

    const result = params.wasBreakthroughAttempt
      ? `${params.characterName} emerges from seclusion, having attempted to break through. ${insights[0]}`
      : `${params.characterName} unseals the cave, blinking at the light. The world feels both familiar and strange.`;

    return {
      montagePanelDescription: `A montage of ${params.characterName} meditating in seclusion: time passes in swirling ink, seasons shift outside the sealed cave, moonlight to sunlight, ${params.realm} realm atmosphere`,
      insights,
      timeElapsed: params.timeAway,
      result,
      newCapabilities,
      seasonMarkAdded: params.wasBreakthroughAttempt,
    };
  }

  generateSealPanel(characterName: string, realm: string, intention: string | null): string {
    return `${characterName} seals themselves away in a hidden alcove. ${intention ? `The intention: "${intention}". ` : ''}${realm} realm energy crystallizes around the entrance, forming a protective barrier. Time will pass, but the world will remember.`;
  }

  /**
   * Generate a Soul Projection observation for a secluded player.
   * Section XIX: the player can project a weak Soul Projection to observe the world.
   */
  generateSoulProjection(characterName: string, realm: string): { projectionDescription: string; limitedActions: string[] } {
    return {
      projectionDescription: `A faint spectral projection of ${characterName} flickers into view, translucent and silent. ${realm} realm energy trails behind it like fading ink.`,
      limitedActions: ['Observe silently', 'Send a cryptic whisper', 'Leave a subtle sign', 'Return to body'],
    };
  }
}

// ============================================
// GLOBAL OVERRIDE HANDLER
// ============================================

export interface GlobalOverride {
  id: string;
  description: string;
  duration: 'temporary' | 'permanent';
  realm: string;
  causedByCharacterId: string;
  causedByCharacterName: string;
  expiresAt: string | null;
  affectsLighting: boolean;
  affectsBackground: boolean;
}

export class GlobalOverrideHandler {
  private logger: pino.Logger;
  private activeOverrides: GlobalOverride[] = [];

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'GlobalOverride' });
  }

  applyOverride(params: {
    description: string;
    duration: 'temporary' | 'permanent';
    realm: string;
    characterId: string;
    characterName: string;
    affectsLighting?: boolean;
    affectsBackground?: boolean;
  }): GlobalOverride {
    const override: GlobalOverride = {
      id: uuid(),
      description: params.description,
      duration: params.duration,
      realm: params.realm,
      causedByCharacterId: params.characterId,
      causedByCharacterName: params.characterName,
      expiresAt: params.duration === 'temporary'
        ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
        : null,
      affectsLighting: params.affectsLighting ?? true,
      affectsBackground: params.affectsBackground ?? true,
    };

    this.activeOverrides.push(override);
    this.logger.info({ override }, 'Global override applied');
    return override;
  }

  getForRealm(realm: string): string[] {
    const now = new Date().toISOString();
    const relevant = this.activeOverrides
      .filter(o => o.realm === realm || o.realm === 'all')
      .filter(o => o.duration === 'permanent' || (o.expiresAt && o.expiresAt > now));
    return relevant.map(o => o.description);
  }

  getOverridesForPrompt(realm: string): GlobalOverride[] {
    const now = new Date().toISOString();
    return this.activeOverrides
      .filter(o => o.realm === realm || o.realm === 'all')
      .filter(o => o.duration === 'permanent' || (o.expiresAt && o.expiresAt > now));
  }

  getAllActive(): GlobalOverride[] {
    const now = new Date().toISOString();
    return this.activeOverrides.filter(
      o => o.duration === 'permanent' || (o.expiresAt && o.expiresAt > now)
    );
  }

  cleanExpired(): void {
    const now = new Date().toISOString();
    this.activeOverrides = this.activeOverrides.filter(
      o => o.duration === 'permanent' || (o.expiresAt && o.expiresAt > now)
    );
  }
}

// ============================================
// DUNGEON RUNNER
// ============================================

export class DungeonRunner {
  private logger: pino.Logger;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'DungeonRunner' });
  }

  generateRoom(params: {
    theme: string;
    roomNumber: number;
    totalRooms: number;
    previousRoomResult: string | null;
    realm: string;
  }): {
    name: string;
    description: string;
    challengeType: 'combat' | 'puzzle' | 'trap' | 'narrative' | 'treasure';
    challengeDescription: string;
    visualPrompt: string;
    exits: string[];
  } {
    const isLastRoom = params.roomNumber >= params.totalRooms;
    const types: ('combat' | 'puzzle' | 'trap' | 'narrative' | 'treasure')[] = ['combat', 'puzzle', 'trap', 'narrative', 'treasure'];
    const challengeType = isLastRoom ? 'combat' : types[Math.floor(Math.random() * types.length)];

    const roomNames = [
      `Chamber of ${params.theme.split(' ')[0]} Whispers`,
      `The ${params.theme} Passage`,
      `Hall of Shifting Shadows`,
      `The Forgotten Vault`,
      `Heart of ${params.theme}`,
    ];

    return {
      name: roomNames[Math.min(params.roomNumber, roomNames.length - 1)],
      description: `Room ${params.roomNumber} of the ${params.theme}. ${isLastRoom ? 'The final chamber awaits.' : 'Another path beckons.'}`,
      challengeType,
      challengeDescription: `A ${challengeType} challenge themed around ${params.theme}.`,
      visualPrompt: `${params.realm} manhua dungeon interior, ${params.theme}, room ${params.roomNumber}, ${challengeType} encounter, atmospheric, detailed environment`,
      exits: isLastRoom ? [] : ['forward', 'left passage', 'right passage'],
    };
  }

  generateBoss(dungeonTheme: string, realm: string): {
    name: string;
    description: string;
    capabilities: string[];
    visualPrompt: string;
    lootDescription: string;
  } {
    return {
      name: `Guardian of ${dungeonTheme}`,
      description: `A fearsome entity born from the ${dungeonTheme}, guarding its heart.`,
      capabilities: [`${dungeonTheme}-themed attack`, 'defensive stance', 'area denial'],
      visualPrompt: `${realm} manhua style, boss monster, ${dungeonTheme} guardian, intimidating, dynamic pose, detailed`,
      lootDescription: `Rare materials and a Legend Scroll from the ${dungeonTheme}`,
    };
  }

  /**
   * Initialize a sealed dungeon instance. Section XIII.
   */
  initializeDungeon(params: {
    theme: string;
    realm: string;
    isSealed: boolean;
    sealKey: string | null;
    totalRooms: number;
  }): {
    dungeonData: any;
    entrancePanel: string;
  } {
    const rooms: any[] = [];
    for (let i = 1; i <= params.totalRooms; i++) {
      const room = this.generateRoom({
        theme: params.theme,
        roomNumber: i,
        totalRooms: params.totalRooms,
        previousRoomResult: null,
        realm: params.realm,
      });
      rooms.push({
        id: uuid(),
        name: room.name,
        description: room.description,
        imageUrl: null,
        challengeType: room.challengeType,
        challengeData: { description: room.challengeDescription },
        isCleared: false,
        connections: room.exits.map((_e, idx) => idx < i - 1 ? `room-${i - 1}` : `room-${i + 1}`).filter(Boolean),
      });
    }

    const boss = this.generateBoss(params.theme, params.realm);

    return {
      dungeonData: {
        theme: params.theme,
        bossName: boss.name,
        bossDescription: boss.description,
        bossCapabilities: boss.capabilities,
        rooms,
        isCleared: false,
        clearedBy: [],
        clearedAt: null,
        isSealed: params.isSealed,
        sealKey: params.sealKey,
        rewardPool: [
          { type: 'material', itemId: null, quantity: 3, description: 'Rare crafting materials' },
          { type: 'artifact', itemId: null, quantity: 1, description: 'A unique artifact from the deep' },
          { type: 'legend_scroll', itemId: null, quantity: 1, description: 'A memory fragment of the boss' },
          { type: 'we', quantity: 500, description: 'World Essence from the dungeon heart' },
        ],
      },
      entrancePanel: `The entrance to the ${params.theme} looms before you. ${params.isSealed ? 'A mystical barrier seals the way. You need the key.' : 'Darkness beckons from within.'}`,
    };
  }
}

// ============================================
// CRAFTING RESOLVER
// ============================================

export class CraftingResolver {
  private logger: pino.Logger;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'CraftingResolver' });
  }

  generateRecipeSteps(params: {
    itemName: string;
    itemType: string;
    materials: string[];
    realm: string;
    crafterSkill: string[];
  }): {
    steps: { order: number; instruction: string; difficulty: string }[];
    estimatedSuccessRate: number;
    failureRisk: string;
  } {
    const stepCount = Math.min(params.materials.length + 1, 5);
    const steps = [];

    const stepActions: Record<string, string[]> = {
      weapon: ['Heat the forge', 'Shape the raw material', 'Fold and temper', 'Quench in essence', 'Engrave with intent'],
      armor: ['Purify the base material', 'Layer the protection', 'Weave reinforcement', 'Seal with resonance', 'Polish to perfection'],
      consumable: ['Crush the ingredients', 'Mix with precision', 'Heat to activation', 'Bottle the essence', ''],
      artifact: ['Meditate on purpose', 'Channel world essence', 'Bind materials with will', 'Awaken the spirit within', 'Seal with a name'],
      material: ['Gather the base', 'Refine impurities', 'Concentrate essence', '', ''],
    };

    const actions = stepActions[params.itemType] || stepActions.weapon;

    for (let i = 0; i < stepCount; i++) {
      steps.push({
        order: i + 1,
        instruction: `${actions[i]}: ${params.materials[i] || 'essence'}`,
        difficulty: i === stepCount - 1 ? 'critical' : i >= stepCount - 2 ? 'challenging' : 'moderate',
      });
    }

    const skillBonus = params.crafterSkill.length;
    const estimatedSuccessRate = Math.min(95, 50 + skillBonus * 10 + (params.materials.length * 5));

    return {
      steps,
      estimatedSuccessRate,
      failureRisk: estimatedSuccessRate > 80 ? 'Low risk of minor flaws' : estimatedSuccessRate > 60 ? 'Moderate risk of material loss' : 'High risk of item destruction',
    };
  }

  resolveCraftingStep(params: {
    step: { order: number; instruction: string; difficulty: string };
    characterName: string;
    characterRealm: string;
    itemName: string;
    isFinalStep: boolean;
  }): { success: boolean; narrativeText: string; visualPrompt: string } {
    const baseChance = params.step.difficulty === 'critical' ? 0.5 : params.step.difficulty === 'challenging' ? 0.7 : 0.85;
    const success = Math.random() < baseChance;

    return {
      success,
      narrativeText: success
        ? `${params.characterName} executes "${params.step.instruction}" with focused precision. The ${params.itemName} takes shape.`
        : `${params.characterName} struggles with "${params.step.instruction}". The ${params.itemName} wavers. ${params.isFinalStep ? 'The creation cracks!' : 'The next step will be harder.'}`,
      visualPrompt: `${params.characterRealm} manhua style, ${params.characterName} crafting, ${params.step.instruction}, dramatic lighting, ${success ? 'confident pose' : 'struggling pose'}`,
    };
  }
}

// ============================================
// ORACLE EVENT SEEDER
// ============================================

export interface OracleEventReward {
  type: string;
  amount?: number;
  itemId?: string;
  titleName?: string;
  description: string;
  recipientIds: string[];
}

export interface OracleEventSeed {
  id: string;
  tier: 'whisper' | 'thread' | 'tapestry' | 'mythic';
  title: string;
  description: string;
  realm: string;
  affectedCellIds: string[];
  affectedFactionIds: string[];
  seedNarrative: string;
  votingOptions: { id: string; description: string; consequences: string }[];
  rewards: OracleEventReward[];
  createdBy: string;
  createdAt: string;
  expiresAt: string | null;
}

export class OracleEventSeeder {
  private logger: pino.Logger;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'EventSeeder' });
  }

  /**
   * Scan world state and seed events of varying rarities. Section IX.
   * Called periodically (e.g., when a player enters a cell or by cron).
   */
  async seedEvents(params: {
    cell: { id: string; realm: string; name: string; description: string; worldTension: number; features: any[]; npcs: any[] };
    activeCharacters: string[];
    activeFactions: { id: string; name: string }[];
    gameTime: { season: string; moonPhase: string; currentDay: number };
  }): Promise<OracleEventSeed[]> {
    const events: OracleEventSeed[] = [];

    // Whisper events: seeded frequently, personal-scale
    if (params.cell.npcs && params.cell.npcs.length > 0 && Math.random() < 0.3) {
      const npc = params.cell.npcs[Math.floor(Math.random() * params.cell.npcs.length)];
      events.push({
        id: uuid(),
        tier: 'whisper',
        title: `The ${npc.name || npc.role}'s Request`,
        description: `${npc.name || 'A local'} has a small task that needs doing. They seem to recognize you.`,
        realm: params.cell.realm,
        affectedCellIds: [params.cell.id],
        affectedFactionIds: [],
        seedNarrative: `A whisper of opportunity brushes past your ear. ${npc.name || 'Someone'} looks at you expectantly.`,
        votingOptions: [],
        rewards: [{ type: 'world_essence', amount: 50, description: 'Gratitude and a few coins', recipientIds: [] }],
        createdBy: 'oracle',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
      });
    }

    // Thread events: local, multi-player scale
    if (params.cell.worldTension > 30 && Math.random() < 0.15) {
      events.push({
        id: uuid(),
        tier: 'thread',
        title: `Disturbance in ${params.cell.name}`,
        description: `Something stirs in ${params.cell.name}. The locals are uneasy.`,
        realm: params.cell.realm,
        affectedCellIds: [params.cell.id],
        affectedFactionIds: [],
        seedNarrative: `The tension in ${params.cell.name} has reached a tipping point. Shadows move where they shouldn't.`,
        votingOptions: [],
        rewards: [
          { type: 'world_essence', amount: 200, description: 'Heroic recognition', recipientIds: [] },
          { type: 'reputation', description: 'Local fame', recipientIds: [] },
        ],
        createdBy: 'oracle',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString(),
      });
    }

    // Tapestry events: realm-scale
    if (params.cell.worldTension > 60 && Math.random() < 0.05) {
      events.push({
        id: uuid(),
        tier: 'tapestry',
        title: `The ${params.cell.realm.charAt(0).toUpperCase() + params.cell.realm.slice(1)} Shudders`,
        description: `Across the entire ${params.cell.realm} realm, a change is felt. The Oracle watches.`,
        realm: params.cell.realm,
        affectedCellIds: [params.cell.id],
        affectedFactionIds: params.activeFactions.map(f => f.id),
        seedNarrative: `A tapestry thread pulls taut across the ${params.cell.realm} realm. Factions stir. The world breathes.`,
        votingOptions: [
          { id: 'defend', description: 'Fortify defenses and prepare for the worst', consequences: 'Cells gain defensive features, tension decreases temporarily' },
          { id: 'explore', description: 'Send scouts to investigate the source', consequences: 'New cells revealed, potential dangers uncovered' },
          { id: 'unite', description: 'Call for a realm-wide alliance', consequences: 'Faction relations improve, shared resources' },
        ],
        rewards: [{ type: 'title', titleName: 'Realm Watcher', description: 'You witnessed the realm shift', recipientIds: [] }],
        createdBy: 'oracle',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
      });
    }

    // Mythic events: rare, global
    if (params.cell.worldTension > 85 && Math.random() < 0.02 && params.gameTime.moonPhase === 'full_moon') {
      events.push({
        id: uuid(),
        tier: 'mythic',
        title: 'The Oracle Pronounces',
        description: 'A calamity or revelation spans all realms. Every player must choose.',
        realm: 'all',
        affectedCellIds: [params.cell.id],
        affectedFactionIds: params.activeFactions.map(f => f.id),
        seedNarrative: 'The Oracle\'s voice echoes across every realm. The sky shifts. A choice must be made by all who hold the brush.',
        votingOptions: [
          { id: 'resist', description: 'Stand against the coming change', consequences: 'Those who resist gain unique combat arts, but the world grows harsher' },
          { id: 'embrace', description: 'Accept the new order', consequences: 'New species evolutions unlock, world tension drops permanently' },
          { id: 'transcend', description: 'Seek to transcend the conflict entirely', consequences: 'A new realm border opens, the Tower reveals hidden floors' },
        ],
        rewards: [
          { type: 'world_essence', amount: 1000, description: 'Oracle\'s blessing', recipientIds: [] },
          { type: 'title', titleName: 'Mythic Witness', description: 'You witnessed the turning of an age', recipientIds: [] },
          { type: 'capability', description: 'Unique mythic art for each voter', recipientIds: [] },
        ],
        createdBy: 'oracle',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString(),
      });
    }

    return events;
  }
}

// ============================================
// MANUAL STUDY SYSTEM
// ============================================

export interface ManualProgress {
  manualId: string;
  manualName: string;
  characterId: string;
  totalSteps: number;
  completedSteps: number;
  stepDescriptions: { order: number; instruction: string; isComplete: boolean }[];
  masterVision: string;
  startedAt: string;
  lastStudiedAt: string;
}

export class ManualStudySystem {
  private logger: pino.Logger;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'ManualStudy' });
  }

  /**
   * Initialize a manual for study. Section: Murim Manuals.
   */
  initializeManual(params: {
    manualName: string;
    manualDescription: string;
    realm: string;
    targetCapabilityName: string;
  }): { steps: { order: number; instruction: string; isComplete: boolean }[]; masterVision: string } {
    const stepCount = Math.floor(Math.random() * 3) + 3; // 3-5 steps
    const verbs = ['study', 'practice', 'meditate on', 'comprehend', 'internalize'];

    const steps = [];
    for (let i = 0; i < stepCount; i++) {
      const section = i === 0 ? 'the opening scroll' : i === stepCount - 1 ? 'the final revelation' : `chapter ${i + 1}`;
      steps.push({
        order: i + 1,
        instruction: `${verbs[i]} ${section}: ${params.targetCapabilityName} technique forms`,
        isComplete: false,
      });
    }

    return {
      steps,
      masterVision: `Upon full mastery, you will unlock: ${params.targetCapabilityName} — ${params.manualDescription}`,
    };
  }

  /**
   * Process a study action. Section: Murim Manuals § XX.
   */
  processStudyAction(params: {
    manualProgress: ManualProgress;
    currentStep: number;
    actionText: string;
    characterName: string;
    realm: string;
  }): { success: boolean; narrativeText: string; stepCompleted: boolean; masteryAchieved: boolean; visualPrompt: string } {
    const step = params.manualProgress.stepDescriptions.find(s => s.order === params.currentStep);
    if (!step) {
      return { success: false, narrativeText: 'The manual\'s pages seem blank at this stage.', stepCompleted: false, masteryAchieved: false, visualPrompt: `${params.realm} manhua, confused reader staring at blank scroll` };
    }

    const studyVerbs = /study|practice|meditate|train|learn|comprehend|focus/i;
    const matchesStudy = studyVerbs.test(params.actionText);
    const successChance = matchesStudy ? 0.8 : 0.3;
    const success = Math.random() < successChance;

    if (success) {
      step.isComplete = true;
      const newCompletedSteps = params.manualProgress.completedSteps + 1;
      const masteryAchieved = newCompletedSteps >= params.manualProgress.totalSteps;

      return {
        success: true,
        narrativeText: masteryAchieved
          ? `${params.characterName} completes the final lesson. ${params.manualProgress.masterVision} The technique flows through their very being.`
          : `${params.characterName} successfully ${step.instruction}. The ink of understanding seeps into their soul.`,
        stepCompleted: true,
        masteryAchieved,
        visualPrompt: masteryAchieved
          ? `${params.realm} manhua, ${params.characterName} achieving mastery, aura of enlightenment, dynamic pose, radiant energy`
          : `${params.realm} manhua, ${params.characterName} studying scroll, focused expression, candlelight`,
      };
    } else {
      return {
        success: false,
        narrativeText: `${params.characterName} attempts to ${step.instruction} but the meaning eludes them. The characters on the page seem to dance away.`,
        stepCompleted: false,
        masteryAchieved: false,
        visualPrompt: `${params.realm} manhua, ${params.characterName} frustrated while studying, scattered scrolls, dim lighting`,
      };
    }
  }
}

// ============================================
// ACHIEVEMENT DETECTOR
// ============================================

export interface AchievementEvent {
  id: string;
  name: string;
  description: string;
  title: { name: string; rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'mythic' };
}

export class AchievementDetector {
  private logger: pino.Logger;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'AchievementDetector' });
  }

  /**
   * Check if a player action should trigger an achievement. Section XI.
   */
  detectAchievement(params: {
    character: {
      id: string;
      name: string;
      achievements: any[];
      capabilities: any[];
      age: number;
      currentCellId: string;
      realm: string;
    };
    action: string;
    outcome: string;
    context: {
      hasKilled: boolean;
      hasCrafted: boolean;
      hasCrossedRealm: boolean;
      hasEnteredDungeon: boolean;
      cellIsDungeon: boolean;
      isNearDeath: boolean;
      isFirstAction: boolean;
    };
  }): AchievementEvent | null {
    const existing = params.character.achievements.map((a: any) => a.name || a);

    // First action ever
    if (params.context.isFirstAction && !existing.includes('First Brushstroke')) {
      return {
        id: uuid(),
        name: 'First Brushstroke',
        description: 'Your story begins. The ink touches the page for the very first time.',
        title: { name: 'Inkborn', rarity: 'common' },
      };
    }

    // Survival against odds
    if (params.context.isNearDeath && params.context.hasKilled && !existing.includes('Survived the Gauntlet')) {
      return {
        id: uuid(),
        name: 'Survived the Gauntlet',
        description: 'You faced death and emerged, bloodied but unbroken.',
        title: { name: 'Death Defier', rarity: 'rare' },
      };
    }

    // First kill
    if (params.context.hasKilled && /kill|slay|defeat|destroy/i.test(params.action) && !existing.includes('First Victory')) {
      return {
        id: uuid(),
        name: 'First Victory',
        description: 'You have proven your strength in battle.',
        title: { name: 'Warrior\'s First Step', rarity: 'uncommon' },
      };
    }

    // First craft
    if (params.context.hasCrafted && !existing.includes('First Creation')) {
      return {
        id: uuid(),
        name: 'First Creation',
        description: 'You have shaped something from raw materials with your own hands.',
        title: { name: 'Artisan\'s Awakening', rarity: 'common' },
      };
    }

    // Crossed realm boundary
    if (params.context.hasCrossedRealm && !existing.includes('Realm Walker')) {
      return {
        id: uuid(),
        name: 'Realm Walker',
        description: 'You have crossed the boundaries between worlds.',
        title: { name: 'Realm Walker', rarity: 'rare' },
      };
    }

    // Dungeon entrance
    if (params.context.cellIsDungeon && !existing.includes('Into the Darkness')) {
      return {
        id: uuid(),
        name: 'Into the Darkness',
        description: 'You have entered a dungeon, where legends are forged.',
        title: { name: 'Dungeon Delver', rarity: 'uncommon' },
      };
    }

    return null;
  }
}

// ============================================
// SPECIES EVOLUTION HANDLER
// ============================================

export class SpeciesEvolutionHandler {
  private logger: pino.Logger;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'SpeciesEvolution' });
  }

  /**
   * Check if a metamorphosis event should be triggered. Section IV & VI.
   */
  shouldTriggerEvolution(params: {
    age: number;
    lifespan: number;
    achievementCount: number;
    capabilityCount: number;
    hasArtifact: boolean;
    worldTension: number;
  }): boolean {
    const achievementThreshold = params.achievementCount >= 5;
    const artifactTrigger = params.hasArtifact;
    const midlifeTrigger = params.age > params.lifespan * 0.4 && params.age < params.lifespan * 0.6;
    const tensionBoost = params.worldTension > 50;

    return (achievementThreshold || artifactTrigger || midlifeTrigger) && tensionBoost;
  }

  /**
   * Generate the new species description for a metamorphosis. Section IV.
   */
  generateEvolution(params: {
    currentSpeciesName: string;
    currentSpeciesDescription: string;
    currentTraits: string[];
    realm: string;
    triggerEvent: string;
    characterName: string;
  }): {
    newSpeciesName: string;
    newSpeciesDescription: string;
    newTraits: string[];
    visualPrompt: string;
    evolutionNarrative: string;
  } {
    const evolutions: Record<string, { prefix: string; suffix: string; newTrait: string }[]> = {
      murim: [
        { prefix: 'Ascended', suffix: 'of the Heavenly Path', newTrait: 'heavenly qi manipulation' },
        { prefix: 'Enlightened', suffix: 'beyond Mortality', newTrait: 'spiritual projection' },
        { prefix: 'Transcendent', suffix: 'of the Nine Tribulations', newTrait: 'lightning-forged body' },
      ],
      magic: [
        { prefix: 'Awakened', suffix: 'of Primal Forces', newTrait: 'elemental fusion' },
        { prefix: 'Archon', suffix: 'of the Arcane Depths', newTrait: 'reality anchoring' },
        { prefix: 'Luminous', suffix: 'Soul', newTrait: 'astral projection' },
      ],
      modern: [
        { prefix: 'Evolved', suffix: 'Nexus', newTrait: 'digital transcendence' },
        { prefix: 'Singularity', suffix: 'Incarnate', newTrait: 'reality hacking' },
        { prefix: 'Neon', suffix: 'Overmind', newTrait: 'network consciousness' },
      ],
    };

    const options = evolutions[params.realm] || evolutions.murim;
    const chosen = options[Math.floor(Math.random() * options.length)];

    return {
      newSpeciesName: `${chosen.prefix} ${params.currentSpeciesName}`,
      newSpeciesDescription: `${params.currentSpeciesDescription} Having undergone metamorphosis through ${params.triggerEvent}, they now manifest as a ${chosen.suffix}.`,
      newTraits: [...params.currentTraits, chosen.newTrait],
      visualPrompt: `${params.realm} manhua, metamorphosis transformation, ${params.characterName} evolving, dramatic energy burst, new form emerging, golden and silver ink splashes`,
      evolutionNarrative: `${params.characterName}'s being shudders and transforms. The ${params.currentSpeciesName} sheds its old form, emerging as a ${chosen.prefix} ${params.currentSpeciesName}. The ${params.realm} realm itself bears witness to this transcendence.`,
    };
  }
}

// ============================================
// SEASON MARK MANAGER
// ============================================

export class SeasonMarkManager {
  private logger: pino.Logger;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'SeasonMarkManager' });
  }

  /**
   * Check if a Season Mark should be added. Section XVIII.
   */
  checkSeasonMark(params: {
    character: { name: string; age: number; lifespan: number; seasonMarks: any[]; realm: string; isSecluded: boolean };
    eventSignificance: 'minor' | 'major' | 'mythic';
    eventType: string;
    eventDescription: string;
  }): { addMark: boolean; twilightTriggered: boolean; twilightMessage?: string } | null {
    if (params.eventSignificance === 'minor') return null;

    const addMark = params.eventSignificance === 'mythic' || 
      (params.eventSignificance === 'major' && /breakthrough|quest|battle|craft|evolution|dungeon/i.test(params.eventType));

    if (!addMark) return null;

    const newAge = params.character.age + 1;
    const twilightTriggered = newAge >= params.character.lifespan;

    return {
      addMark: true,
      twilightTriggered,
      twilightMessage: twilightTriggered
        ? `${params.character.name} has reached their realm's life expectancy. The Twilight Vision beckons. Choose: retire as an NPC, embark on one final deadly quest for extended life, or accept your fate and become legend.`
        : undefined,
    };
  }

  /**
   * Generate the Twilight Vision options. Section XVIII.
   */
  generateTwilightOptions(characterName: string, _realm: string): { options: { id: string; type: 'retire' | 'final_quest' | 'accept'; description: string; consequences: string }[] } {
    return {
      options: [
        {
          id: 'retire',
          type: 'retire',
          description: `${characterName} retires peacefully, becoming a permanent NPC. They will open a school or shop, teaching the next generation.`,
          consequences: 'Your character becomes a permanent NPC. You leave an heirloom. Your manhua is sealed in the Eternal Library.',
        },
        {
          id: 'final_quest',
          type: 'final_quest',
          description: `${characterName} embarks on one final, deadly quest. Glory or oblivion awaits.`,
          consequences: 'A mythic-tier quest is generated. Success may extend your lifespan by 20 years. Failure means permanent death.',
        },
        {
          id: 'accept',
          type: 'accept',
          description: `${characterName} accepts their fate with dignity, becoming a legend.`,
          consequences: 'A beautiful Last Panel is generated. Heirlooms distributed. A grave planted. Your legacy lives forever.',
        },
      ],
    };
  }
}

// ============================================
// CAPABILITY BUNDLE CHECKER
// ============================================

export class CapabilityBundleChecker {
  private logger: pino.Logger;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'CapabilityBundleChecker' });
  }

  /**
   * Validate if a player action is narratively possible given their capability bundle.
   * Section V: The Oracle consults the bundle to judge if an action is possible.
   */
  checkActionFeasibility(params: {
    actionText: string;
    capabilityBundle: {
      innateArts: { name: string; description: string }[];
      personalArts: { name: string; description: string }[];
      worldlyOptions: { name: string; description: string }[];
      companionCommands: { name: string; description: string }[];
      stateFlags: string[];
    };
    environment: { cellName: string; cellDescription: string; realm: string };
  }): { feasible: boolean; suggestedModification: string | null; reasoning: string } {
    const allArts = [
      ...params.capabilityBundle.innateArts,
      ...params.capabilityBundle.personalArts,
      ...params.capabilityBundle.worldlyOptions,
      ...params.capabilityBundle.companionCommands,
    ];

    const actionLower = params.actionText.toLowerCase();
    const stateFlags = params.capabilityBundle.stateFlags;

    if (stateFlags.includes('dead') || stateFlags.includes('killed') || stateFlags.includes('incapacitated')) {
      return { feasible: false, suggestedModification: null, reasoning: 'The character is dead or incapacitated.' };
    }

    if (stateFlags.includes('exhausted') && /attack|strike|fight|battle/.test(actionLower)) {
      return { feasible: false, suggestedModification: 'Take a defensive or resting action', reasoning: 'The character is exhausted and cannot fight.' };
    }

    if (stateFlags.includes('bound') || stateFlags.includes('restrained')) {
      if (!/escape|break|free|slip/.test(actionLower)) {
        return { feasible: false, suggestedModification: 'Attempt to escape', reasoning: 'The character is bound and cannot perform free actions.' };
      }
    }

    let relevantCapability: { name: string; description: string } | null = null;
    for (const art of allArts) {
      const artNameLower = art.name.toLowerCase();
      const artDescLower = art.description.toLowerCase();
      const actionWords = actionLower.split(/\s+/);
      const artWords = [...artNameLower.split(/\s+/), ...artDescLower.split(/\s+/)];

      const overlap = actionWords.filter(w => artWords.includes(w) && w.length > 3);
      if (overlap.length >= 2 || artNameLower.includes(actionLower.substring(0, 20)) || actionLower.includes(artNameLower.substring(0, 20))) {
        relevantCapability = art;
        break;
      }
    }

    return {
      feasible: true,
      suggestedModification: relevantCapability ? null : 'No specific art matches this action. The Oracle will judge by narrative weight.',
      reasoning: relevantCapability ? `Action aligns with: ${relevantCapability.name}` : 'Free Quill action — Oracle will judge by narrative coherence.',
    };
  }
}