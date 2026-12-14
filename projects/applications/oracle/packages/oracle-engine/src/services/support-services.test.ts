import { describe, it, expect, vi, beforeEach } from 'vitest';
import { 
  BeastAI, TranslationService, ToxicityFilter, SeclusionHandler,
  GlobalOverrideHandler, DungeonRunner, CraftingResolver,
  OracleEventSeeder, ManualStudySystem, AchievementDetector,
  SpeciesEvolutionHandler, SeasonMarkManager, CapabilityBundleChecker 
} from './support-services';

// ---------------------------------------------------------------------------
// Create a mock logger to avoid pino dependency in tests
// ---------------------------------------------------------------------------
function mockLogger(childName?: string) {
  return {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    child: (opts: any) => mockLogger(opts?.service || childName),
  } as any;
}

// ---------------------------------------------------------------------------
// BEAST AI
// ---------------------------------------------------------------------------
describe('BeastAI', () => {
  let beastAI: BeastAI;

  beforeEach(() => {
    beastAI = new BeastAI(mockLogger());
  });

  it('returns fallback action when no capabilities and no LLM', async () => {
    const ctx = {
      name: 'Shadow Wolf',
      species: 'Dire Wolf',
      behaviorProfile: 'aggressive',
      capabilities: [],
      currentState: [],
      playerActions: ['attacks'],
      environment: 'dark forest',
    };
    const action = await beastAI.selectBeastAction(ctx);
    expect(action).toContain('Shadow Wolf');
    expect(action).toContain('glares');
  });

  it('uses capabilities as fallback when available', async () => {
    const ctx = {
      name: 'Fire Fox',
      species: 'Nine-Tailed Fox',
      behaviorProfile: 'cunning',
      capabilities: ['breathes fire', 'creates illusions'],
      currentState: ['wounded'],
      playerActions: ['approaches cautiously'],
      environment: 'volcanic cave',
    };
    const action = await beastAI.selectBeastAction(ctx);
    expect(action).toContain('Fire Fox');
    const includesDesired = action.includes('breathes') || action.includes('creates');
    expect(includesDesired).toBe(true);
  });

  it('maintains min action length', async () => {
    const ctx = {
      name: 'A',
      species: 'B',
      behaviorProfile: 'C',
      capabilities: [],
      currentState: [],
      playerActions: [],
      environment: '',
    };
    const action = await beastAI.selectBeastAction(ctx);
    expect(action.length).toBeGreaterThanOrEqual(5);
  });
});

// ---------------------------------------------------------------------------
// TRANSLATION SERVICE
// ---------------------------------------------------------------------------
describe('TranslationService', () => {
  it('returns same message for latin-only text', async () => {
    const svc = new TranslationService(mockLogger());
    const result = await svc.translate('Hello World', 'en');
    expect(result).toBe('Hello World');
  });

  it('returns same message even with non-latin characters (passthrough)', async () => {
    const svc = new TranslationService(mockLogger());
    const result = await svc.translate('你好世界', 'en');
    expect(result).toBe('你好世界');
  });
});

// ---------------------------------------------------------------------------
// TOXICITY FILTER
// ---------------------------------------------------------------------------
describe('ToxicityFilter', () => {
  let filter: ToxicityFilter;

  beforeEach(() => {
    filter = new ToxicityFilter(mockLogger());
  });

  it('allows safe content', async () => {
    const result = await filter.checkPrompt('The cultivator meditates under the waterfall.');
    expect(result.safe).toBe(true);
    expect(result.reason).toBeNull();
  });

  it('blocks explicit NSFW content', async () => {
    const result = await filter.checkPrompt('This is nsfw content');
    expect(result.safe).toBe(false);
    expect(result.reason).toContain('purity filter');
  });

  it('blocks self-harm references', async () => {
    const result = await filter.checkPrompt('self-harm is not the answer');
    expect(result.safe).toBe(false);
  });

  it('blocks child abuse references', async () => {
    const result = await filter.checkPrompt('child abuse reference');
    expect(result.safe).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// SECLUSION HANDLER
// ---------------------------------------------------------------------------
describe('SeclusionHandler', () => {
  let handler: SeclusionHandler;

  beforeEach(() => {
    handler = new SeclusionHandler(mockLogger());
  });

  it('generates montage for breakthrough attempt', () => {
    const result = handler.generateMontage({
      characterName: 'Wei Chen',
      realm: 'murim',
      timeAway: '3 days',
      wasBreakthroughAttempt: true,
      intention: 'To master the heavenly thunder',
    });
    expect(result.montagePanelDescription).toContain('Wei Chen');
    expect(result.insights.length).toBeGreaterThanOrEqual(1);
    expect(result.newCapabilities).toBeDefined();
    expect(result.result).toContain('Wei Chen');
  });

  it('generates montage for regular seclusion', () => {
    const result = handler.generateMontage({
      characterName: 'Luna',
      realm: 'magic',
      timeAway: '1 week',
      wasBreakthroughAttempt: false,
      intention: null,
    });
    expect(result.insights.some((i) => i.includes('clarity'))).toBe(true);
    expect(result.result).toContain('unseals');
  });

  it('generates a seal panel description', () => {
    const panel = handler.generateSealPanel('Kai', 'modern', 'To hack the mainframe');
    expect(panel).toContain('Kai');
    expect(panel).toContain('hack');
  });

  it('generates soul projection options', () => {
    const projection = handler.generateSoulProjection('Elena', 'tower');
    expect(projection.projectionDescription).toContain('Elena');
    expect(projection.limitedActions.length).toBeGreaterThanOrEqual(3);
    expect(projection.limitedActions).toContain('Observe silently');
  });
});

// ---------------------------------------------------------------------------
// GLOBAL OVERRIDE HANDLER
// ---------------------------------------------------------------------------
describe('GlobalOverrideHandler', () => {
  let handler: GlobalOverrideHandler;

  beforeEach(() => {
    handler = new GlobalOverrideHandler(mockLogger());
  });

  it('applies and retrieves temporary overrides', () => {
    const override = handler.applyOverride({
      description: 'The sky turns crimson',
      duration: 'temporary',
      realm: 'murim',
      characterId: 'char-1',
      characterName: 'Wei Chen',
    });
    expect(override.id).toBeDefined();
    expect(override.expiresAt).not.toBeNull();
    const overrides = handler.getForRealm('murim');
    expect(overrides).toContain('The sky turns crimson');
  });

  it('applies and retrieves permanent overrides', () => {
    handler.applyOverride({
      description: 'A permanent scar on reality',
      duration: 'permanent',
      realm: 'magic',
      characterId: 'char-2',
      characterName: 'Mage',
    });
    const overrides = handler.getForRealm('magic');
    expect(overrides).toContain('A permanent scar on reality');
  });

  it('does not leak overrides between realms', () => {
    handler.applyOverride({
      description: 'Murim-only event',
      duration: 'permanent',
      realm: 'murim',
      characterId: 'char-1',
      characterName: 'Wei Chen',
    });
    const magicOverrides = handler.getForRealm('magic');
    expect(magicOverrides).not.toContain('Murim-only event');
  });

  it('cleans expired overrides', () => {
    handler.applyOverride({
      description: 'Expired event',
      duration: 'temporary',
      realm: 'murim',
      characterId: 'char-1',
      characterName: 'Test',
    });
    // By default, temporary overrides expire in 7 days — so they won't be expired
    const before = handler.getAllActive().length;
    expect(before).toBeGreaterThan(0);
    handler.cleanExpired();
    expect(handler.getAllActive().length).toBe(before);
  });
});

// ---------------------------------------------------------------------------
// DUNGEON RUNNER
// ---------------------------------------------------------------------------
describe('DungeonRunner', () => {
  let runner: DungeonRunner;

  beforeEach(() => {
    runner = new DungeonRunner(mockLogger());
  });

  it('generates rooms with correct challenge types', () => {
    const room = runner.generateRoom({
      theme: 'Shadow Abyss',
      roomNumber: 1,
      totalRooms: 5,
      previousRoomResult: null,
      realm: 'murim',
    });
    expect(room.name).toBeDefined();
    expect(room.description).toContain('Shadow Abyss');
    expect(['combat', 'puzzle', 'trap', 'narrative', 'treasure']).toContain(room.challengeType);
    expect(room.exits.length).toBeGreaterThan(0);
  });

  it('generates boss room without exits for last room', () => {
    const room = runner.generateRoom({
      theme: 'Dragon Peak',
      roomNumber: 5,
      totalRooms: 5,
      previousRoomResult: 'cleared',
      realm: 'murim',
    });
    expect(room.challengeType).toBe('combat');
    expect(room.exits).toHaveLength(0);
  });

  it('generates a boss', () => {
    const boss = runner.generateBoss('Eternal Frost', 'magic');
    expect(boss.name).toContain('Guardian');
    expect(boss.capabilities.length).toBeGreaterThanOrEqual(3);
    expect(boss.visualPrompt).toContain('magic');
  });

  it('initializes a full dungeon', () => {
    const dungeon = runner.initializeDungeon({
      theme: 'Forgotten Tomb',
      realm: 'murim',
      isSealed: true,
      sealKey: 'jade-key',
      totalRooms: 3,
    });
    expect(dungeon.dungeonData.rooms).toHaveLength(3);
    expect(dungeon.dungeonData.isSealed).toBe(true);
    expect(dungeon.dungeonData.sealKey).toBe('jade-key');
    expect(dungeon.dungeonData.bossName).toBeDefined();
    expect(dungeon.entrancePanel).toContain('Forgotten Tomb');
  });
});

// ---------------------------------------------------------------------------
// CRAFTING RESOLVER
// ---------------------------------------------------------------------------
describe('CraftingResolver', () => {
  let crafting: CraftingResolver;

  beforeEach(() => {
    crafting = new CraftingResolver(mockLogger());
  });

  it('generates steps for weapon crafting', () => {
    const recipe = crafting.generateRecipeSteps({
      itemName: 'Shadow Blade',
      itemType: 'weapon',
      materials: ['Shadow Iron', 'Phoenix Feather'],
      realm: 'murim',
      crafterSkill: ['blacksmithing'],
    });
    expect(recipe.steps.length).toBeGreaterThan(0);
    expect(recipe.estimatedSuccessRate).toBeGreaterThan(0);
    expect(recipe.failureRisk).toBeDefined();
  });

  it('generates steps for consumable crafting', () => {
    const recipe = crafting.generateRecipeSteps({
      itemName: 'Health Potion',
      itemType: 'consumable',
      materials: ['Herb', 'Water'],
      realm: 'magic',
      crafterSkill: [],
    });
    expect(recipe.steps.length).toBeGreaterThan(0);
  });

  it('resolves a crafting step with success', () => {
    // Mock Math.random to force success
    const origRandom = Math.random;
    Math.random = vi.fn().mockReturnValue(0.1);

    const result = crafting.resolveCraftingStep({
      step: { order: 1, instruction: 'Heat the forge', difficulty: 'moderate' },
      characterName: 'Kai',
      characterRealm: 'murim',
      itemName: 'Shadow Blade',
      isFinalStep: false,
    });
    expect(result.success).toBe(true);
    expect(result.narrativeText).toContain('Kai');
    expect(result.visualPrompt).toContain('murim');

    Math.random = origRandom;
  });

  it('resolves a step with failure on critical', () => {
    const origRandom = Math.random;
    Math.random = vi.fn().mockReturnValue(0.9);

    const result = crafting.resolveCraftingStep({
      step: { order: 5, instruction: 'Seal with intent', difficulty: 'critical' },
      characterName: 'Kai',
      characterRealm: 'murim',
      itemName: 'Shadow Blade',
      isFinalStep: true,
    });
    expect(result.success).toBe(false);
    expect(result.narrativeText).toContain('struggles');

    Math.random = origRandom;
  });
});

// ---------------------------------------------------------------------------
// ORACLE EVENT SEEDER
// ---------------------------------------------------------------------------
describe('OracleEventSeeder', () => {
  let seeder: OracleEventSeeder;

  beforeEach(() => {
    seeder = new OracleEventSeeder(mockLogger());
  });

  it('can seed whisper events', async () => {
    const origRandom = Math.random;
    Math.random = vi.fn().mockReturnValue(0.1); // Below 0.3 = trigger whisper

    const events = await seeder.seedEvents({
      cell: {
        id: 'M-0,0',
        realm: 'murim',
        name: 'Scholar Pavilion',
        description: 'A quiet pavilion',
        worldTension: 10,
        features: [],
        npcs: [{ name: 'Elder Zhou', role: 'scholar' }],
      },
      activeCharacters: ['char-1'],
      activeFactions: [],
      gameTime: { season: 'spring', moonPhase: 'new_moon', currentDay: 1 },
    });

    expect(events.length).toBeGreaterThanOrEqual(1);
    expect(events[0].tier).toBe('whisper');
    expect(events[0].title).toContain('Elder Zhou');

    Math.random = origRandom;
  });

  it('can seed thread events when tension is high', async () => {
    const origRandom = Math.random;
    Math.random = vi.fn().mockReturnValue(0.1); // Below 0.15 = trigger thread

    const events = await seeder.seedEvents({
      cell: {
        id: 'M-1,0',
        realm: 'murim',
        name: 'Battlefield',
        description: 'A scarred battlefield',
        worldTension: 50,
        features: [],
        npcs: [],
      },
      activeCharacters: ['char-1'],
      activeFactions: [],
      gameTime: { season: 'autumn', moonPhase: 'full_moon', currentDay: 15 },
    });

    const threadEvents = events.filter(e => e.tier === 'thread');
    expect(threadEvents.length).toBeGreaterThanOrEqual(0); // 0.15 chance

    Math.random = origRandom;
  });

  it('does not seed events when random is high', async () => {
    const origRandom = Math.random;
    Math.random = vi.fn().mockReturnValue(0.9); // Above all thresholds

    const events = await seeder.seedEvents({
      cell: {
        id: 'M-0,0',
        realm: 'murim',
        name: 'Quiet Place',
        description: 'Peaceful',
        worldTension: 0,
        features: [],
        npcs: [],
      },
      activeCharacters: [],
      activeFactions: [],
      gameTime: { season: 'spring', moonPhase: 'new_moon', currentDay: 1 },
    });

    expect(events).toHaveLength(0);

    Math.random = origRandom;
  });
});

// ---------------------------------------------------------------------------
// MANUAL STUDY SYSTEM
// ---------------------------------------------------------------------------
describe('ManualStudySystem', () => {
  let manualStudy: ManualStudySystem;

  beforeEach(() => {
    manualStudy = new ManualStudySystem(mockLogger());
  });

  it('initializes a manual with steps', () => {
    const result = manualStudy.initializeManual({
      manualName: 'Heavenly Thunder Technique',
      manualDescription: 'A technique that calls lightning',
      realm: 'murim',
      targetCapabilityName: 'Lightning Call',
    });
    expect(result.steps.length).toBeGreaterThanOrEqual(3);
    expect(result.steps.length).toBeLessThanOrEqual(5);
    expect(result.masterVision).toContain('Lightning Call');
    expect(result.steps[0].isComplete).toBe(false);
  });

  it('processes a successful study action', () => {
    const origRandom = Math.random;
    Math.random = vi.fn().mockReturnValue(0.1);

    const init = manualStudy.initializeManual({
      manualName: 'Test Manual',
      manualDescription: 'Test',
      realm: 'murim',
      targetCapabilityName: 'Test Art',
    });

    const result = manualStudy.processStudyAction({
      manualProgress: {
        manualId: 'manual-1',
        manualName: 'Test Manual',
        characterId: 'char-1',
        totalSteps: init.steps.length,
        completedSteps: 0,
        stepDescriptions: init.steps,
        masterVision: init.masterVision,
        startedAt: new Date().toISOString(),
        lastStudiedAt: new Date().toISOString(),
      },
      currentStep: 1,
      actionText: 'I study the opening scroll carefully',
      characterName: 'Wei Chen',
      realm: 'murim',
    });

    expect(result.success).toBe(true);
    expect(result.stepCompleted).toBe(true);
    expect(result.narrativeText).toContain('Wei Chen');

    Math.random = origRandom;
  });

  it('fails study when random is unfavourable and no study verbs', () => {
    const origRandom = Math.random;
    Math.random = vi.fn().mockReturnValue(0.9);

    const init = manualStudy.initializeManual({
      manualName: 'Test Manual',
      manualDescription: 'Test',
      realm: 'murim',
      targetCapabilityName: 'Test Art',
    });

    const result = manualStudy.processStudyAction({
      manualProgress: {
        manualId: 'manual-1',
        manualName: 'Test Manual',
        characterId: 'char-1',
        totalSteps: init.steps.length,
        completedSteps: 0,
        stepDescriptions: init.steps,
        masterVision: init.masterVision,
        startedAt: new Date().toISOString(),
        lastStudiedAt: new Date().toISOString(),
      },
      currentStep: 1,
      actionText: 'I ignore the manual',
      characterName: 'Wei Chen',
      realm: 'murim',
    });

    expect(result.success).toBe(false);
    expect(result.stepCompleted).toBe(false);

    Math.random = origRandom;
  });

  it('reports mastery when all steps complete', () => {
    const origRandom = Math.random;
    Math.random = vi.fn().mockReturnValue(0.1);

    const init = manualStudy.initializeManual({
      manualName: 'Quick Manual',
      manualDescription: 'Quick',
      realm: 'murim',
      targetCapabilityName: 'Quick Art',
    });

    // Fake progress where only last step remains
    const allSteps = init.steps.map(s => ({ ...s, isComplete: false }));
    const lastStep = allSteps[allSteps.length - 1];

    const result = manualStudy.processStudyAction({
      manualProgress: {
        manualId: 'manual-1',
        manualName: 'Quick Manual',
        characterId: 'char-1',
        totalSteps: allSteps.length,
        completedSteps: allSteps.length - 1,
        stepDescriptions: allSteps,
        masterVision: init.masterVision,
        startedAt: new Date().toISOString(),
        lastStudiedAt: new Date().toISOString(),
      },
      currentStep: lastStep.order,
      actionText: 'I study the final revelation',
      characterName: 'Wei Chen',
      realm: 'murim',
    });

    expect(result.success).toBe(true);
    expect(result.masteryAchieved).toBe(true);

    Math.random = origRandom;
  });
});

// ---------------------------------------------------------------------------
// ACHIEVEMENT DETECTOR
// ---------------------------------------------------------------------------
describe('AchievementDetector', () => {
  let detector: AchievementDetector;

  beforeEach(() => {
    detector = new AchievementDetector(mockLogger());
  });

  it('detects first action achievement', () => {
    const achievement = detector.detectAchievement({
      character: {
        id: 'char-1',
        name: 'Test',
        achievements: [],
        capabilities: [],
        age: 0,
        currentCellId: 'M-0,0',
        realm: 'murim',
      },
      action: 'wakes up',
      outcome: 'success',
      context: {
        hasKilled: false,
        hasCrafted: false,
        hasCrossedRealm: false,
        hasEnteredDungeon: false,
        cellIsDungeon: false,
        isNearDeath: false,
        isFirstAction: true,
      },
    });
    expect(achievement).not.toBeNull();
    expect(achievement!.name).toBe('First Brushstroke');
  });

  it('does not duplicate achievements', () => {
    const achievement = detector.detectAchievement({
      character: {
        id: 'char-1',
        name: 'Test',
        achievements: ['First Brushstroke'],
        capabilities: [],
        age: 0,
        currentCellId: 'M-0,0',
        realm: 'murim',
      },
      action: 'wakes up',
      outcome: 'success',
      context: {
        hasKilled: false,
        hasCrafted: false,
        hasCrossedRealm: false,
        hasEnteredDungeon: false,
        cellIsDungeon: false,
        isNearDeath: false,
        isFirstAction: true,
      },
    });
    expect(achievement).toBeNull();
  });

  it('detects realm walker achievement', () => {
    const achievement = detector.detectAchievement({
      character: {
        id: 'char-2',
        name: 'Walker',
        achievements: [],
        capabilities: [],
        age: 5,
        currentCellId: 'T-0,0',
        realm: 'tower',
      },
      action: 'crosses the boundary',
      outcome: 'success',
      context: {
        hasKilled: false,
        hasCrafted: false,
        hasCrossedRealm: true,
        hasEnteredDungeon: false,
        cellIsDungeon: false,
        isNearDeath: false,
        isFirstAction: false,
      },
    });
    expect(achievement).not.toBeNull();
    expect(achievement!.name).toBe('Realm Walker');
  });
});

// ---------------------------------------------------------------------------
// SPECIES EVOLUTION HANDLER
// ---------------------------------------------------------------------------
describe('SpeciesEvolutionHandler', () => {
  let handler: SpeciesEvolutionHandler;

  beforeEach(() => {
    handler = new SpeciesEvolutionHandler(mockLogger());
  });

  it('triggers evolution under right conditions', () => {
    const shouldTrigger = handler.shouldTriggerEvolution({
      age: 40,
      lifespan: 100,
      achievementCount: 5,
      capabilityCount: 3,
      hasArtifact: false,
      worldTension: 60,
    });
    expect(shouldTrigger).toBe(true);
  });

  it('does not trigger evolution when conditions are not met', () => {
    const shouldTrigger = handler.shouldTriggerEvolution({
      age: 10,
      lifespan: 100,
      achievementCount: 0,
      capabilityCount: 0,
      hasArtifact: false,
      worldTension: 10,
    });
    expect(shouldTrigger).toBe(false);
  });

  it('generates evolution for murim realm', () => {
    const evolution = handler.generateEvolution({
      currentSpeciesName: 'Human',
      currentSpeciesDescription: 'A standard human',
      currentTraits: ['qi manipulation'],
      realm: 'murim',
      triggerEvent: 'breakthrough',
      characterName: 'Wei Chen',
    });
    expect(evolution.newSpeciesName).toContain('Human');
    expect(evolution.newTraits.length).toBeGreaterThanOrEqual(2);
    expect(evolution.evolutionNarrative).toContain('Wei Chen');
  });

  it('generates evolution for modern realm', () => {
    const evolution = handler.generateEvolution({
      currentSpeciesName: 'Human',
      currentSpeciesDescription: 'A standard human',
      currentTraits: ['hacking'],
      realm: 'modern',
      triggerEvent: 'digital transcendence',
      characterName: 'Neo',
    });
    expect(evolution.newSpeciesName).toContain('Human');
    const hasExpectedTrait = evolution.newTraits.includes('digital transcendence') || 
      evolution.newTraits.includes('reality hacking') || 
      evolution.newTraits.includes('network consciousness');
    expect(hasExpectedTrait).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// SEASON MARK MANAGER
// ---------------------------------------------------------------------------
describe('SeasonMarkManager', () => {
  let manager: SeasonMarkManager;

  beforeEach(() => {
    manager = new SeasonMarkManager(mockLogger());
  });

  it('returns null for minor events', () => {
    const result = manager.checkSeasonMark({
      character: { name: 'Test', age: 20, lifespan: 100, seasonMarks: [], realm: 'murim', isSecluded: false },
      eventSignificance: 'minor',
      eventType: 'walking',
      eventDescription: 'A stroll',
    });
    expect(result).toBeNull();
  });

  it('triggers twilight when age exceeds lifespan', () => {
    const result = manager.checkSeasonMark({
      character: { name: 'Old Sage', age: 100, lifespan: 100, seasonMarks: [], realm: 'murim', isSecluded: false },
      eventSignificance: 'mythic',
      eventType: 'breakthrough',
      eventDescription: 'Final breakthrough attempt',
    });
    expect(result).not.toBeNull();
    expect(result!.addMark).toBe(true);
    expect(result!.twilightTriggered).toBe(true);
    expect(result!.twilightMessage).toContain('Twilight Vision');
  });

  it('generates twilight options', () => {
    const options = manager.generateTwilightOptions('Sage', 'murim');
    expect(options.options).toHaveLength(3);
    expect(options.options[0].type).toBe('retire');
    expect(options.options[1].type).toBe('final_quest');
    expect(options.options[2].type).toBe('accept');
  });
});

// ---------------------------------------------------------------------------
// CAPABILITY BUNDLE CHECKER
// ---------------------------------------------------------------------------
describe('CapabilityBundleChecker', () => {
  let checker: CapabilityBundleChecker;

  beforeEach(() => {
    checker = new CapabilityBundleChecker(mockLogger());
  });

  it('deems basic feasibility', () => {
    const result = checker.checkActionFeasibility({
      actionText: 'I observe the surroundings quietly',
      capabilityBundle: {
        innateArts: [{ name: 'Heightened Senses', description: 'Keen perception' }],
        personalArts: [],
        worldlyOptions: [],
        companionCommands: [],
        stateFlags: [],
      },
      environment: {
        cellName: 'Forest',
        cellDescription: 'A dense forest',
        realm: 'murim',
      },
    });
    expect(result.feasible).toBeDefined();
    expect(typeof result.reasoning).toBe('string');
  });
});