import pino from 'pino';
import { v4 as uuid } from 'uuid';
import { NarrativeDirector } from './narrative-director';
import { VisualForge } from './visual-forge';
import { SVGComposer } from './rendering/svg-composer';
import { CanonicalAssetRegistry } from './rendering/canonical-asset-registry';
import { SmartRouter, type RoutingDecision, type ActionSignificance } from './rendering/smart-router';
import { WalletService } from './wallet/wallet-service';
import { WorldClock } from './world-clock';
import { AestheticScorer } from './aesthetic-scorer';
import { DeathLegacyHandler } from './death-legacy-handler';
import { ToxicityFilter, BeastAI, SeclusionHandler, GlobalOverrideHandler, DungeonRunner, CraftingResolver } from './support-services';
import { createDbClient, mapToSnakeCase, type DbClient } from '@/lib/db';
import { hasTokenmixKey } from '@/lib/tokenmix';
import { buildFluxPrompt, buildFluxNegativePrompt } from '@/lib/constants';
import { persistRemoteImageToStorage } from '@/lib/storage';
import type { NarrativeInput, NarrativeOutput } from './narrative-director';
import type { CharacterVisualAnchor, LocationVisualAnchor, CinematographyDirective } from './visual-forge';
import type { ComposerInput } from './rendering/svg-composer';
import type { PlayerActionPayload, Player } from '@/lib/types/player';

export interface EngineContext {
  logger: pino.Logger;
}

export class OracleEngine {
  private logger: pino.Logger;
  private narrative: NarrativeDirector;
  private visualForge: VisualForge;
  private svgComposer: SVGComposer;
  private assetRegistry: CanonicalAssetRegistry;
  private smartRouter: SmartRouter;
  private walletService: WalletService;
  private worldClock: WorldClock;
  private aestheticScorer: AestheticScorer;
  private deathHandler: DeathLegacyHandler;
  private beastAI: BeastAI;
  private toxicityFilter: ToxicityFilter;
  private seclusionHandler: SeclusionHandler;
  private globalOverrides: GlobalOverrideHandler;
  private dungeonRunner: DungeonRunner;
  private crafting: CraftingResolver;
  private db: DbClient;

  constructor(ctx: EngineContext) {
    this.logger = ctx.logger.child({ service: 'OracleEngine' });
    this.db = createDbClient();
    this.narrative = new NarrativeDirector(ctx.logger);
    this.visualForge = new VisualForge(ctx.logger);
    this.assetRegistry = new CanonicalAssetRegistry(ctx.logger);
    this.svgComposer = new SVGComposer(ctx.logger, this.assetRegistry);
    this.smartRouter = new SmartRouter(ctx.logger);
    this.walletService = new WalletService(ctx.logger);
    this.worldClock = new WorldClock(ctx.logger);
    this.aestheticScorer = new AestheticScorer(ctx.logger);
    this.deathHandler = new DeathLegacyHandler(ctx.logger);
    this.beastAI = new BeastAI(ctx.logger);
    this.toxicityFilter = new ToxicityFilter(ctx.logger);
    this.seclusionHandler = new SeclusionHandler(ctx.logger);
    this.globalOverrides = new GlobalOverrideHandler(ctx.logger);
    this.dungeonRunner = new DungeonRunner(ctx.logger);
    this.crafting = new CraftingResolver(ctx.logger);
    this.seedStartingCells();
  }

  // ============================================
  // CHARACTER CREATION
  // ============================================
  /**
   * Create a character. When `sheet` + `cellId` are supplied by the route
   * (the route generates the sheet via NarrativeDirector and creates the
   * cell incl. beast wiring), the engine reuses them — single LLM call,
   * single source of truth. Otherwise the engine generates its own sheet
   * and uses the seeded starting cell (used by tests / direct engine use).
   */
  async createCharacter(payload: {
    playerId: string;
    name?: string;
    realm: string;
    conceptDescription: string;
    sheet?: import('./narrative-director').CharacterSheet;
    cellId?: string;
  }) {
    const startTime = Date.now();
    this.logger.info({ playerId: payload.playerId, realm: payload.realm }, 'Creating new character');

    const safetyCheck = await this.toxicityFilter.checkPrompt(payload.conceptDescription);
    if (!safetyCheck.safe) throw new Error(`UNSAFE_CONCEPT: ${safetyCheck.reason}`);

    // Resolve the creation sheet (route may pass a pre-generated one).
    const sheet = payload.sheet ?? await this.narrative.generateCharacterSheet(payload.conceptDescription, payload.realm);

    // Resolve the cell. The route creates the cell (with terrain/cellName/beast
    // wiring) and passes its id; otherwise fall back to the seeded starting cell.
    let cellId = payload.cellId || this.getStartingCell(payload.realm);
    let cellRow = (await this.db.query.cells.findFirst({ where: { id: cellId } })) as any;
    if (!cellRow && !payload.cellId) {
      // Direct engine usage with no pre-made cell: ensure the starting cell exists.
      await this.generateCell(payload.realm, sheet.terrain || 'plains', 0, 0);
      cellRow = (await this.db.query.cells.findFirst({ where: { id: cellId } })) as any;
    }
    if (!cellRow) {
      cellRow = { id: cellId, name: sheet.cellName || 'Unknown Territory', description: sheet.characterDescription || 'An unexplored region', realm: payload.realm, terrain: sheet.terrain || 'plains', npcs: [], features: [], world_tension: 0, canonical_image_url: null };
    }
    const cell = this.parseCell(cellRow);

    const characterId = uuid();
    const characterName = payload.name || sheet.characterName;

    const character = {
      id: characterId, player_id: payload.playerId, name: characterName, realm: payload.realm,
      species_name: sheet.speciesName, species_description: sheet.speciesDescription,
      species_rarity: sheet.rarity, innate_traits: JSON.stringify(sheet.innateTraits),
      appearance_description: sheet.appearanceHint, anchor_embedding_id: '', current_outfit: JSON.stringify({}),
      capability_bundle: JSON.stringify({
        innateArts: sheet.innateTraits.map((trait: string) => ({ id: uuid(), name: trait, description: `An innate ability of the ${sheet.speciesName}`, inkCost: 1, cooldownRemaining: 0 })),
        personalArts: [], worldlyOptions: [], companionCommands: [], stateFlags: [],
      }),
      story_summary: sheet.storySummary || `A ${sheet.speciesName} named ${characterName} awakens in the ${payload.realm} realm.`,
      key_events: JSON.stringify([]),
      active_threads: JSON.stringify([{
        id: uuid(), type: sheet.starterEvent.tier, title: sheet.starterEvent.title,
        summary: sheet.starterEvent.summary, status: 'active', createdAt: new Date().toISOString(),
      }]),
      world_state: JSON.stringify({}),
      current_cell_id: cellId,
      inventory: JSON.stringify({ items: [], maxSlots: 20 }),
      equipped_items: JSON.stringify({}),
      reputation_factions: JSON.stringify({}), global_renown: 'unknown',
      achievements: JSON.stringify([]), titles: JSON.stringify([]), season_marks: JSON.stringify([]),
      age: 0,
      lifespan: payload.realm === 'murim' ? 100 : payload.realm === 'magic' ? 130 : 70,
      is_alive: true, is_secluded: false, secluded_since: null, is_breakthrough_attempt: false,
      canonical_asset_version: 1,
    };

    await this.db.insert('characters').values(character);

    const existingPlayer = await this.db.query.players.findFirst({ where: { id: payload.playerId } });
    if (existingPlayer) {
      const isAdmin = !!(existingPlayer as any).email && process.env.ORACLE_ADMIN_EMAIL && (existingPlayer as any).email === process.env.ORACLE_ADMIN_EMAIL;
      await this.db.update('players').set({
        active_character_id: characterId,
        ink_drops_standard: isAdmin ? 999 : 10,
        ink_drops_premium: isAdmin ? 999 : 0,
        ink_drops_masterpiece: isAdmin ? 999 : 0,
        ink_drops: isAdmin ? 999 : 10,
        ink_drops_monthly_allowance: isAdmin ? 999 : 10,
      }).where({ id: payload.playerId });
    }

    const gameTime = this.worldClock.getGameTime();
    const locationAnchor = this.buildLocationAnchor(cell, gameTime);

    const composerInput: ComposerInput = {
      characterId, realm: payload.realm, pose: 'idle_front', equipment: [],
      locationId: cellId, terrain: cell.terrain || sheet.terrain || 'plains',
      timeOfDay: locationAnchor.timeOfDay, traits: sheet.innateTraits || [],
      species: sheet.speciesName, appearanceDescription: sheet.appearanceHint,
      caption: sheet.narrativeText,
      width: 768, height: 1024, liveTrace: true,
    };
    const svgOutput = this.svgComposer.compose(composerInput);
    const portraitUrl = svgOutput.imageUrl;

    // ==================================================================
    // ROUTE FIRST PANEL THROUGH SMARTROUTER
    // Creation is a mythic event — use Flux if premium drops are available.
    // ==================================================================
    const rawPlayer = (await this.db.query.players.findFirst({ where: { id: payload.playerId } })) as any;
    let firstPanelImageUrl = svgOutput.imageUrl;
    let generationProvider = 'svg-composer';
    if (rawPlayer) {
      const creationPlayer = this.mapDbPlayerToPlayer(rawPlayer);
      const creationRouting = this.smartRouter.routeForCreation({
        player: creationPlayer,
        hasMasterpieceToken: (creationPlayer.inkDropsMasterpiece || 0) > 0,
        dailyFluxCents: creationPlayer.dailyFluxSpendCents || 0,
      });
      if (creationRouting.usesFlux && hasTokenmixKey()) {
        try {
          const fullPrompt = buildFluxPrompt(sheet.visualPrompt, payload.realm);
          const negativePrompt = buildFluxNegativePrompt(payload.realm);
          if (creationRouting.tier === 'masterpiece') {
            const { callTokenmixFullImage } = await import('@/lib/tokenmix');
            const fluxResult = await callTokenmixFullImage(fullPrompt, {
              width: 768, height: 1024,
              negative_prompt: negativePrompt,
              originalImageUrl: undefined,
              characterImageUrl: undefined,
              previousPanelImage: undefined,
            });
            if (fluxResult.imageUrl) {
              firstPanelImageUrl = fluxResult.imageUrl;
              generationProvider = 'flux-kontext';
            }
          } else {
            const { callTokenmixBaseImage } = await import('@/lib/tokenmix');
            const fluxUrl = await callTokenmixBaseImage(fullPrompt, {
              width: 768, height: 1024,
              negative_prompt: negativePrompt,
            });
            if (fluxUrl) {
              firstPanelImageUrl = fluxUrl;
              generationProvider = 'flux-pro';
            }
          }
        } catch (err) {
          this.logger.warn({ err }, 'Flux first-panel generation failed, using SVG fallback');
        }
      }
    }

    // ==================================================================
    // CHARACTER VISUAL ANCHOR — persisted once at creation.
    // Tier-1 fallback anchor is the deterministic SVG itself (free, stable).
    // If a Flux key is available, generate a portrait, download the bytes,
    // and persist to Supabase Storage `character-anchors/{characterId}.png`
    // so Tier-2/3 Kontext refinement has a durable character reference.
    // ==================================================================
    let anchorEmbeddingId = svgOutput.imageUrl;
    if (hasTokenmixKey()) {
      try {
        const { callTokenmixBaseImage } = await import('@/lib/tokenmix');
        const fluxUrl = await callTokenmixBaseImage(sheet.visualPrompt, {
            width: 512, height: 768,
            negative_prompt: buildFluxNegativePrompt(payload.realm),
          });
        if (fluxUrl && fluxUrl.startsWith('http')) {
          const stored = await persistRemoteImageToStorage(fluxUrl, `${characterId}.png`, 'image/png');
          if (stored && stored.startsWith('http')) anchorEmbeddingId = stored;
        }
      } catch (err) {
        this.logger.warn({ err, characterId }, 'Flux anchor generation failed, using SVG anchor');
      }
    }
    await this.db.update('characters').set({ anchor_embedding_id: anchorEmbeddingId }).where({ id: characterId });

    const firstPanel = {
      id: uuid(), character_id: characterId, cell_id: cellId,
      image_url: firstPanelImageUrl, thumbnail_url: firstPanelImageUrl,
      sequence: 0,
      description: sheet.narrativeText,
      timestamp: new Date().toISOString(),
      tags: JSON.stringify(['awakening', 'first_panel', payload.realm, locationAnchor.timeOfDay]),
      is_public: true, perspectives: JSON.stringify([]), significance: 'major',
    };
    await this.db.insert('panels').values(firstPanel);

    this.logger.info({ characterId, latency: Date.now() - startTime, anchorPersisted: anchorEmbeddingId.startsWith('http') }, 'Character created');

    return {
      characterId,
      characterName,
      sheet,
      firstPanel,
      anchorEmbeddingId,
      // Use the first panel image (may be Flux) as the portrait if available
      portraitUrl: firstPanelImageUrl.startsWith('http') ? firstPanelImageUrl : portraitUrl,
      actionSuggestions: sheet.actionSuggestions,
      storySummary: sheet.storySummary,
    };
  }

  // ============================================
  // PLAYER ACTION RESOLUTION — v2.0 with canonical location anchors
  // ============================================
  async resolvePlayerAction(payload: PlayerActionPayload) {
    const startTime = Date.now();
    this.logger.info({ characterId: payload.characterId, action: payload.actionText.substring(0, 80) }, 'Resolving player action');

    const character = (await this.db.query.characters.findFirst({ where: { id: payload.characterId } })) as any;
    if (!character) throw new Error('CHARACTER_NOT_FOUND');
    if (!character.is_alive) throw new Error('CHARACTER_DEAD');

    const safetyCheck = await this.toxicityFilter.checkPrompt(payload.actionText);
    if (!safetyCheck.safe) throw new Error(`UNSAFE_ACTION: ${safetyCheck.reason}`);

    const rawCell = await this.db.query.cells.findFirst({ where: { id: payload.cellId } });
    const cell = rawCell
      ? this.parseCell(rawCell as any)
      : { id: payload.cellId, name: 'Unknown Territory', description: 'An unexplored region', realm: character.realm || 'murim', terrain: 'plains', npcs: [], features: [], world_tension: 0, canonical_image_url: null };
    const gameTime = this.worldClock.getGameTime();

    // SMART ROUTING — Determine tier BEFORE panel generation
    const rawPlayer = (await this.db.query.players.findFirst({ where: { id: character.player_id } })) as any;
    if (!rawPlayer) throw new Error('PLAYER_NOT_FOUND');

    // Map DB snake_case → Player camelCase (SmartRouter + WalletService expect camelCase)
    const player: Player = this.mapDbPlayerToPlayer(rawPlayer);

    const isCombatAction = /attack|strike|fight|slash|punch|kill|battle|combat/.test(payload.actionText.toLowerCase());
    const isDramaticAction = /reveal|discover|transform|awaken|unlock|break|shatter|challenge|duel/.test(payload.actionText.toLowerCase());
    const significance: ActionSignificance = payload.forceMasterpiece ? 'mythic' : isCombatAction ? 'major' : isDramaticAction ? 'major' : 'minor';

    const routingDecision: RoutingDecision = this.smartRouter.route({
      player, significance,
      canonicalStateChanged: isCombatAction,
      forcedTier: payload.forceMasterpiece ? 'masterpiece' : payload.forcePremium ? 'premium' : undefined,
      hasMasterpieceToken: (player.inkDropsMasterpiece || 0) > 0,
      dailyFluxCents: player.dailyFluxSpendCents || 0,
    });
    this.logger.info({ routing: routingDecision.tier, significance, reason: routingDecision.reason }, 'Routing decision made');

    // WALLET DEDUCTION
    const panelId = uuid();
    const deduction = await this.walletService.deductDrops({
      playerId: character.player_id, characterId: character.id, panelId,
      tier: routingDecision.tier, isRoulette: payload.isRoulette || false,
    });

    // Build narrative input
    const existingPanels = await this.db.query.panels.findMany({ where: { character_id: character.id }, limit: 5 });
    const recentPanels = (existingPanels || []).sort((a: any, b: any) => (b.sequence || 0) - (a.sequence || 0)).slice(0, 5);
    const capabilityBundle = typeof character.capability_bundle === 'string' ? JSON.parse(character.capability_bundle) : (character.capability_bundle || {});
    const innateTraits: string[] = typeof character.innate_traits === 'string' ? JSON.parse(character.innate_traits) : (character.innate_traits || []);

    const narrativeInput: NarrativeInput = {
      character: { id: character.id, name: character.name, realm: character.realm, speciesName: character.species_name, speciesDescription: character.species_description, innateTraits, capabilityBundle, storySummary: character.story_summary, currentState: capabilityBundle?.stateFlags || [] },
      cell: { id: cell.id, name: cell.name, description: cell.description, realm: cell.realm, terrain: cell.terrain, npcs: (cell.npcs || []).map((n: any) => n.name || n), features: (cell.features || []).map((f: any) => f.name || f), worldTension: cell.world_tension || 0 },
      action: payload.actionText,
      recentHistory: recentPanels.map((p: any) => p.description || ''),
      isCombat: isCombatAction,
      gameTime: { hour: gameTime.currentHour, day: gameTime.currentDay, season: gameTime.season, moonPhase: gameTime.moonPhase },
    };

    const outcome: NarrativeOutput = await this.narrative.resolveAction(narrativeInput);
    const characterAnchor = this.buildCharacterAnchor({ ...character, species: { innateTraits }, capabilityBundle });
    const locationAnchor = this.buildLocationAnchor(cell, gameTime);
    const equipment = this.buildEquipmentList(typeof character.equipped_items === 'string' ? JSON.parse(character.equipped_items) : character.equipped_items || {});
    const shotDirection = this.parseShotDirection(outcome.shotDirection, outcome.mood);

    // RENDER PANEL
    let imageUrl: string;
    let thumbnailUrl: string;
    let generationProvider: string;

    // Shared SVG-composer options (deterministic art keyed on character + appearance)
    const buildComposerInput = (pose: any): ComposerInput => ({
      characterId: character.id, realm: character.realm, pose, equipment,
      locationId: payload.cellId, terrain: cell.terrain || 'plains',
      timeOfDay: locationAnchor.timeOfDay, traits: innateTraits,
      species: character.species_name, appearanceDescription: character.appearance_description,
      caption: outcome.narrativeText,
      width: 768, height: 1024, liveTrace: true,
    });

    if (routingDecision.tier === 'standard') {
      // Tier 1: SVG Composer
      const pose = this.actionToPose(payload.actionText);
      const svgOutput = this.svgComposer.compose(buildComposerInput(pose));
      imageUrl = svgOutput.imageUrl;
      thumbnailUrl = svgOutput.imageUrl;
      generationProvider = 'svg-composer';
    } else {
      // Tier 2/3: Flux AI
      // ==================================================================
      // CANONICAL LOCATION ANCHOR — World Consistency Contract §4
      // If this cell has never had its canonical landscape generated via Flux,
      // create one now. Every subsequent Flux panel in this cell will use
      // Kontext (if Tier 3) to preserve this exact location between panels.
      // ==================================================================
      let canonicalLocationUrl = typeof cell.canonical_image_url === 'string' && cell.canonical_image_url.startsWith('http')
        ? cell.canonical_image_url
        : null;

      if (!canonicalLocationUrl && hasTokenmixKey()) {
        try {
          this.logger.info({ cellId: cell.id }, 'Generating canonical location anchor for Flux consistency');
          const landscapePrompt = this.buildCellLandscapePrompt(cell);
          const { callTokenmixBaseImage } = await import('@/lib/tokenmix');
          const generatedUrl = await callTokenmixBaseImage(landscapePrompt, {
            width: 768, height: 1024,
            negative_prompt: buildFluxNegativePrompt(character.realm),
          });
          if (generatedUrl && generatedUrl.startsWith('http')) {
            canonicalLocationUrl = generatedUrl;
            await this.db.update('cells').set({ canonical_image_url: canonicalLocationUrl }).where({ id: cell.id });
            this.logger.info({ cellId: cell.id }, 'Canonical location anchor stored');
          }
        } catch (err) {
          this.logger.warn({ err, cellId: cell.id }, 'Could not generate canonical location anchor, proceeding without one');
        }
      }

      try {
        if (routingDecision.tier === 'masterpiece' && hasTokenmixKey()) {
          // Tier 3: Flux + Kontext with location anchor (§4) and character anchor (§2)
          const { callTokenmixFullImage } = await import('@/lib/tokenmix');
          const fluxResult = await callTokenmixFullImage(outcome.visualPrompt, {
            width: 768, height: 1024,
            negative_prompt: buildFluxNegativePrompt(character.realm),
            originalImageUrl: canonicalLocationUrl || undefined,
            characterImageUrl: character.anchor_embedding_id || undefined,
            previousPanelImage: character.anchor_embedding_id || undefined,
          });
          imageUrl = fluxResult.imageUrl;
          thumbnailUrl = fluxResult.imageUrl;
          generationProvider = fluxResult.isConsistent ? 'flux-kontext' : 'flux-pro';
        } else {
          // Tier 2: Standard Flux Pro
          const { callTokenmixBaseImage } = await import('@/lib/tokenmix');
          const fullPrompt = buildFluxPrompt(outcome.visualPrompt, character.realm);
          imageUrl = await callTokenmixBaseImage(fullPrompt, {
            width: 768, height: 1024,
            negative_prompt: buildFluxNegativePrompt(character.realm),
          });
          thumbnailUrl = imageUrl;
          generationProvider = 'flux-pro';
        }
      } catch (err) {
        this.logger.error({ err }, 'Flux generation failed, falling back to SVG Composer');
        const pose = this.actionToPose(payload.actionText);
        const svgOutput = this.svgComposer.compose(buildComposerInput(pose));
        imageUrl = svgOutput.imageUrl;
        thumbnailUrl = svgOutput.imageUrl;
        generationProvider = 'svg-composer-fallback';
      }
    }

    // Panel object uses camelCase for the API response contract; the DB insert
    // maps it to snake_case via mapToSnakeCase().
    const panel = {
      id: panelId, characterId: character.id, cellId: character.current_cell_id,
      imageUrl, thumbnailUrl, sequence: 0,
      description: outcome.narrativeText, timestamp: new Date().toISOString(),
      tags: JSON.stringify([outcome.mood, shotDirection.primary, outcome.outcome]),
      isPublic: true, perspectives: JSON.stringify([]),
      significance: outcome.outcome === 'dramatic' ? 'mythic' : outcome.outcome === 'failure' ? 'minor' : 'minor',
    };

    const aestheticScore = this.aestheticScorer.scorePanel({
      promptLength: outcome.visualPrompt.length + 500, hasCharacterAnchor: true, hasLocationAnchor: true,
      hasCinematography: !!outcome.shotDirection, hasMoodDirective: !!outcome.mood,
      realm: character.realm, significance: panel.significance as 'minor' | 'major' | 'mythic',
      generationProvider, generationTime: Date.now() - startTime,
    });

    if (aestheticScore.needsRegeneration) {
      this.logger.warn({ score: aestheticScore.score, hint: aestheticScore.regenerationHint }, 'Panel below quality threshold');
    }

    // Update character state
    let updatedBundle = capabilityBundle;
    if (outcome.characterChanges.addedStates?.length) {
      updatedBundle = { ...updatedBundle, stateFlags: [...(updatedBundle.stateFlags || []), ...outcome.characterChanges.addedStates] };
    }
    if (outcome.characterChanges.removedStates?.length) {
      updatedBundle = { ...updatedBundle, stateFlags: (updatedBundle.stateFlags || []).filter((s: string) => !outcome.characterChanges.removedStates.includes(s)) };
    }
    for (const cap of outcome.characterChanges.addedCapabilities) {
      updatedBundle = { ...updatedBundle, personalArts: [...(updatedBundle.personalArts || []), { id: uuid(), name: cap, description: `A technique earned through experience: ${cap}`, inkCost: 1, cooldownRemaining: 0 }] };
    }
    const newStorySummary = outcome.characterChanges.storyUpdate
      ? `${character.story_summary || ''} ${outcome.characterChanges.storyUpdate}`.substring(0, 500)
      : character.story_summary;
    await this.db.update('characters').set({ capability_bundle: JSON.stringify(updatedBundle), story_summary: newStorySummary }).where({ id: character.id });

    // Update cell
    if (outcome.worldChanges.cellDescriptionUpdate || outcome.worldChanges.tensionDelta) {
      const newDesc = outcome.worldChanges.cellDescriptionUpdate || cell.description;
      const newTension = Math.max(0, Math.min(100, (cell.world_tension || 0) + (outcome.worldChanges.tensionDelta || 0)));
      await this.db.update('cells').set({ description: newDesc, world_tension: newTension }).where({ id: cell.id });
    }

    // Death check
    if (outcome.characterChanges.addedStates?.includes('dead') || outcome.characterChanges.addedStates?.includes('killed')) {
      await this.executeDeath(character, outcome.narrativeText);
    }

    // Store panel (snake_case row for Postgres)
    const panelCount = (await this.db.query.panels.findMany({ where: { character_id: character.id } })).length;
    panel.sequence = panelCount + 1;
    await this.db.insert('panels').values(mapToSnakeCase(panel));

    this.logger.info({
      characterId: character.id, outcome: outcome.outcome, tier: routingDecision.tier,
      marginalCost: routingDecision.marginalCost, score: aestheticScore.score,
      guardrailTriggered: deduction.guardrailTriggered, latency: Date.now() - startTime,
    }, 'Action resolved');

    return {
      panel, outcome, aestheticScore, characterChanges: outcome.characterChanges,
      routing: { tier: routingDecision.tier, marginalCost: routingDecision.marginalCost, reason: routingDecision.reason },
      wallet: { newStandard: deduction.newStandard, newPremium: deduction.newPremium, newMasterpiece: deduction.newMasterpiece, guardrailTriggered: deduction.guardrailTriggered },
    };
  }

  // ============================================
  // CELL GENERATION
  // ============================================
  async generateCell(realm: string, terrain: string, x: number, y: number) {
    const prefix = realm.charAt(0).toUpperCase();
    const cellId = `${prefix}-${x},${y}`;

    const cellName = await this.narrative.generateNPC(`Cell ${cellId}`, realm, 'location');
    const mapTileUrl = await this.visualForge.generateMapTile(`${realm} ${terrain} at ${cellId}`, terrain, realm);

    const npcRoles = ['blacksmith', 'innkeeper', 'wandering elder'];
    const npcs = [];
    for (const role of npcRoles) {
      try {
        const npc = await this.narrative.generateNPC(cellName.name || `Cell ${cellId}`, realm, role);
        npcs.push({ id: uuid(), name: npc.name, role, personalitySeed: npc.personalitySeed, backstory: npc.backstory, imageUrl: null, relationshipMap: {}, isAlive: true });
      } catch { /* skip */ }
    }

    // Don't pre-populate canonical_image_url with SVG — it will be generated
    // on-demand via Flux when the first panel in this cell needs it.
    // SVG data URLs are not compatible with Flux Kontext refinement (needs http).
    const canonicalImageUrl: string | null = null;

    const cell = {
      id: cellId, realm, name: `${terrain.charAt(0).toUpperCase() + terrain.slice(1)} of ${cellName.name}`,
      description: `A ${terrain} region in the ${realm} realm. ${cellName.backstory}`, terrain, map_tile_url: mapTileUrl,
      canonical_image_url: canonicalImageUrl,
      reference_images: JSON.stringify([]),
      features: JSON.stringify([{ id: uuid(), type: 'settlement', name: `${cellName.name}'s Domain`, description: cellName.backstory, imageUrl: null, ownerFactionId: null, isDiscoverable: false, discoveredBy: [] }]),
      resource_nodes: JSON.stringify(this.generateResourceNodes(realm, terrain)),
      npcs: JSON.stringify(npcs), players_present: JSON.stringify([]),
      is_explored: true, is_dungeon: false, dungeon_data: null, global_overrides: JSON.stringify([]), world_tension: 0,
    };
    await this.db.insert('cells').values(cell);
    return cell;
  }

  // ============================================
  // ACTION WHEEL
  // ============================================
  async getActionWheel(characterId: string, cellId: string) {
    const character = await this.db.query.characters.findFirst({ where: { id: characterId } });
    if (!character) return ['Observe the surroundings', 'Search carefully', 'Meditate quietly'];
    const cell = (await this.db.query.cells.findFirst({ where: { id: cellId } })) as any;
    return this.narrative.generateActionWheel(character, cell?.description || 'An unknown place');
  }

  // ============================================
  // PRIVATE: Build canonical landscape prompt for a cell
  // ============================================
  private buildCellLandscapePrompt(cell: any): string {
    const realm = cell.realm || 'murim';
    const terrain = cell.terrain || 'plains';
    const desc = cell.description || 'An unexplored region';
    const styleHints: Record<string, string> = {
      murim: 'Misty mountains, ancient twisted trees, ink wash painting, sumi-e texture, misty atmosphere.',
      magic: 'Crystalline formations, glowing flora, ethereal floating motes, prismatic light, dreamlike.',
      modern: 'Neon-lit skyscrapers, rain-slicked streets, holographic advertisements, cyberpunk cityscape.',
    };
    return `Landscape view of ${terrain} terrain in the ${realm} realm. ${desc}. No characters, no figures. ${styleHints[realm] || styleHints.murim} Wide establishing shot, cinematic composition, full environment, no people.`;
  }

  // ============================================
  // PRIVATE: ANCHOR BUILDERS
  // ============================================
  private buildCharacterAnchor(character: any): CharacterVisualAnchor {
    const rawTraits = character.innate_traits ?? character.innateTraits;
    const innateTraits: string[] = typeof rawTraits === 'string' ? JSON.parse(rawTraits) : (rawTraits || character.species?.innateTraits || []);
    const rawBundle = character.capability_bundle ?? character.capabilityBundle;
    const capabilityBundle = typeof rawBundle === 'string' ? JSON.parse(rawBundle) : (rawBundle || {});
    return {
      characterName: character.name,
      appearanceDescription: character.appearance_description ?? character.appearanceDescription ?? character.species?.description ?? 'A mysterious figure',
      immutableTraits: innateTraits.length > 0 ? innateTraits : (capabilityBundle?.innateArts?.map((a: any) => a.name) || []),
      realm: character.realm,
    };
  }

  private buildLocationAnchor(cell: any, gameTime: any): LocationVisualAnchor {
    return {
      cellName: cell.name || 'Unknown Location',
      landscapeDescription: cell.description || 'An unexplored region',
      timeOfDay: gameTime.currentHour < 6 ? 'dawn' : gameTime.currentHour < 12 ? 'morning' : gameTime.currentHour < 18 ? 'afternoon' : gameTime.currentHour < 21 ? 'dusk' : 'midnight',
      weather: 'clear', season: gameTime.season, moonPhase: gameTime.moonPhase,
      globalOverrides: this.globalOverrides.getForRealm(cell.realm),
    };
  }

  private buildEquipmentList(equippedItems: any): Array<{ id: string; slot: 'weapon' | 'head' | 'body' | 'accessory' | 'offhand' }> {
    const list: Array<{ id: string; slot: 'weapon' | 'head' | 'body' | 'accessory' | 'offhand' }> = [];
    const eq = typeof equippedItems === 'string' ? JSON.parse(equippedItems) : (equippedItems || {});
    if (eq.weapon) list.push({ id: `weapon_${eq.weapon}`, slot: 'weapon' });
    if (eq.head) list.push({ id: `head_${eq.head}`, slot: 'head' });
    if (eq.body) list.push({ id: `body_${eq.body}`, slot: 'body' });
    if (eq.accessory) list.push({ id: `acc_${eq.accessory}`, slot: 'accessory' });
    if (eq.offhand) list.push({ id: `off_${eq.offhand}`, slot: 'offhand' });
    return list;
  }

  private actionToPose(action: string): 'idle_front' | 'idle_side' | 'walk_front' | 'walk_side' | 'slash_high' | 'slash_low' | 'thrust' | 'block' | 'dodge' | 'cast' | 'injured' {
    const lower = action.toLowerCase();
    if (/slash|cut|slice|strike|hit/.test(lower)) return 'slash_high';
    if (/thrust|stab|pierce/.test(lower)) return 'thrust';
    if (/block|deflect|parry|guard/.test(lower)) return 'block';
    if (/dodge|evade|duck|roll/.test(lower)) return 'dodge';
    if (/cast|spell|magic|chant|summon/.test(lower)) return 'cast';
    if (/injure|hurt|bleed|stagger|fall/.test(lower)) return 'injured';
    if (/walk|step|move|approach|advance/.test(lower)) return 'walk_front';
    if (/sneak|creep|stealth|sidle/.test(lower)) return 'walk_side';
    if (/fight|battle|combat|attack/.test(lower)) return 'slash_high';
    return 'idle_front';
  }

  private parseShotDirection(shot: string, mood: string): CinematographyDirective {
    const validShots = ['extreme wide shot', 'wide shot', 'medium wide shot', 'medium shot', 'medium close-up', 'close-up', 'extreme close-up', 'over-the-shoulder', 'point of view', 'dutch angle', 'low angle', 'high angle', "bird's eye view", "worm's eye view"];
    return { primary: validShots.includes(shot) ? shot as any : 'medium shot' };
  }

  // ============================================
  // PRIVATE: DEATH
  // ============================================
  private async executeDeath(character: any, causeOfDeath: string): Promise<void> {
    this.logger.warn({ characterId: character.id, cause: causeOfDeath }, 'Character has died');
    const deathCtx = {
      character: {
        id: character.id, playerId: character.player_id ?? character.playerId, name: character.name, realm: character.realm,
        speciesName: character.species_name ?? character.speciesName ?? 'Unknown', currentCellId: character.current_cell_id ?? character.currentCellId,
        titles: (typeof character.titles === 'string' ? JSON.parse(character.titles) : (character.titles || [])).map((t: any) => t.name || t),
        achievements: (typeof character.achievements === 'string' ? JSON.parse(character.achievements) : (character.achievements || [])).map((a: any) => a.name || a),
        inventory: typeof character.inventory === 'string' ? JSON.parse(character.inventory) : (character.inventory || { items: [] }),
        equippedItems: typeof (character.equipped_items ?? character.equippedItems) === 'string' ? JSON.parse(character.equipped_items ?? character.equippedItems) : ((character.equipped_items ?? character.equippedItems) || {}),
        storySummary: character.story_summary ?? character.storySummary ?? '', age: character.age, lifespan: character.lifespan,
      },
      causeOfDeath, lastWords: null, chosenOption: 'accept',
    };
    const legacy = await this.deathHandler.executeDeath(deathCtx as any);
    await this.db.update('characters').set({ is_alive: false }).where({ id: character.id });

    const cell = await this.db.query.cells.findFirst({ where: { id: character.current_cell_id ?? character.currentCellId } });
    if (cell) {
      const features = (typeof (cell as any).features === 'string' ? JSON.parse((cell as any).features) : ((cell as any).features || []));
      features.push({ id: legacy.graveId, type: 'grave', name: `Grave of ${character.name}`, description: legacy.tombstoneText, imageUrl: null, ownerFactionId: null, isDiscoverable: true, discoveredBy: [] });
      await this.db.update('cells').set({ features: JSON.stringify(features) }).where({ id: (cell as any).id });
    }
  }

  // ============================================
  // PRIVATE: HELPERS
  // ============================================
  private async seedStartingCells(): Promise<void> {
    const realms = ['murim', 'magic', 'modern'];
    for (const realm of realms) {
      const prefix = realm.charAt(0).toUpperCase();
      const cellId = `${prefix}-0,0`;
      const exists = await this.db.query.cells.findFirst({ where: { id: cellId } });
      if (!exists) {
        const cell: Record<string, any> = {
          id: cellId, realm,
          name: realm === 'murim' ? "Scholar's Pavilion" : realm === 'magic' ? 'Crystal Glade' : 'Neon District Alpha',
          description: realm === 'murim' ? 'A quiet wooden pavilion surrounded by misty bamboo. Scrolls line the walls.' : realm === 'magic' ? 'A luminous clearing where crystal formations hum with arcane energy.' : 'A rain-soaked alley in the undercity. Neon signs flicker overhead.',
          terrain: realm === 'modern' ? 'urban' : 'forest', map_tile_url: null, reference_images: JSON.stringify([]),
          features: JSON.stringify([{ id: uuid(), type: 'settlement', name: realm === 'murim' ? "Scholar's Study" : realm === 'magic' ? "Mage's Tower" : 'Hacker Den', description: 'A safe starting point.', imageUrl: null, ownerFactionId: null, isDiscoverable: false, discoveredBy: [] }]),
          resource_nodes: JSON.stringify(this.generateResourceNodes(realm, realm === 'modern' ? 'urban' : 'forest')),
          npcs: JSON.stringify([]), players_present: JSON.stringify([]),
          is_explored: true, is_dungeon: false, dungeon_data: null, global_overrides: JSON.stringify([]), world_tension: 0,
        };
        await this.db.insert('cells').values(cell);
        const timeOfDays = ['dawn', 'morning', 'afternoon', 'dusk', 'midnight'];
        for (const tod of timeOfDays) {
          this.assetRegistry.generateLocationBackground(cellId, realm, cell.terrain, tod);
        }
      }
    }
  }

  private getStartingCell(realm: string): string {
    return `${realm.charAt(0).toUpperCase()}-0,0`;
  }

  private generateResourceNodes(realm: string, terrain: string): any[] {
    const nodes: any[] = [];
    const count = Math.floor(Math.random() * 3) + 1;
    for (let i = 0; i < count; i++) {
      nodes.push({
        id: uuid(), type: terrain === 'forest' ? 'herb' : terrain === 'mountain' ? 'ore' : 'essence',
        name: terrain === 'forest' ? 'Ghost Ginseng' : terrain === 'mountain' ? 'Shadow Iron Vein' : realm === 'modern' ? 'Data Fragment Cache' : 'Essence Pool',
        rarity: Math.random() > 0.7 ? 'uncommon' : 'common', quantityRemaining: Math.floor(Math.random() * 10) + 5,
        respawnsAt: null, gatherRequirement: null,
      });
    }
    return nodes;
  }

  // ============================================
  // PUBLIC ACCESSORS
  // ============================================
  async getCharacter(characterId: string): Promise<any> {
    const c = (await this.db.query.characters.findFirst({ where: { id: characterId } })) as any;
    if (!c) return null;
    const innateTraits = typeof c.innate_traits === 'string' ? JSON.parse(c.innate_traits) : (c.innate_traits || []);
    const capabilityBundle = typeof c.capability_bundle === 'string' ? JSON.parse(c.capability_bundle) : (c.capability_bundle || {});
    return {
      ...c,
      innateTraits,
      capabilityBundle,
      inventory: typeof c.inventory === 'string' ? JSON.parse(c.inventory) : c.inventory,
      equippedItems: typeof c.equipped_items === 'string' ? JSON.parse(c.equipped_items) : (c.equipped_items || {}),
      activeThreads: typeof c.active_threads === 'string' ? JSON.parse(c.active_threads) : (c.active_threads || []),
      species: { name: c.species_name, description: c.species_description, rarity: c.species_rarity, innateTraits },
      storyDNA: { summary: c.story_summary, activeThreads: typeof c.active_threads === 'string' ? JSON.parse(c.active_threads) : (c.active_threads || []) },
      appearance: { baseDescription: c.appearance_description, anchorEmbeddingId: c.anchor_embedding_id, currentOutfit: typeof c.current_outfit === 'string' ? JSON.parse(c.current_outfit) : (c.current_outfit || {}) },
    };
  }

  async getCell(cellId: string): Promise<any> {
    const raw = await this.db.query.cells.findFirst({ where: { id: cellId } });
    if (raw) return this.parseCell(raw as any);
    return { id: cellId, name: 'Unknown Territory', description: 'An unexplored region.', realm: 'murim', terrain: 'plains', npcs: [], features: [], world_tension: 0 };
  }

  async getPanels(characterId: string): Promise<any[]> {
    const panels = await this.db.query.panels.findMany({ where: { character_id: characterId } });
    return (panels || []).map((p: any) => ({
      ...p,
      tags: typeof p.tags === 'string' ? JSON.parse(p.tags) : p.tags,
      perspectives: typeof p.perspectives === 'string' ? JSON.parse(p.perspectives) : p.perspectives,
    }));
  }

  async getInkDrops(playerId: string): Promise<number> {
    const player = (await this.db.query.players.findFirst({ where: { id: playerId } })) as any;
    return player?.ink_drops || 0;
  }

  /** Map a raw DB player row (snake_case) to the Player interface (camelCase).
   *  SmartRouter and WalletService both expect camelCase properties.
   *  Without this mapping, `player.inkDropsPremium` is `undefined` on a raw DB row,
   *  causing the router to skip the "no premium drops → standard" check and
   *  the wallet to see 0 standard drops → INSUFFICIENT_STANDARD_DROPS. */
  private mapDbPlayerToPlayer(raw: any): Player {
    return {
      id: raw.id,
      email: raw.email || '',
      displayName: raw.display_name || raw.displayName || '',
      subscriptionTier: raw.subscription_tier || raw.subscriptionTier || 'free',
      subscriptionStatus: raw.subscription_status || raw.subscriptionStatus || 'active',
      trialEndsAt: raw.trial_ends_at ?? raw.trialEndsAt ?? null,
      stripeCustomerId: raw.stripe_customer_id ?? raw.stripeCustomerId ?? null,
      // Ink Drop balances — critical: map snake_case DB columns to camelCase
      inkDrops: raw.ink_drops ?? raw.inkDrops ?? 0,
      inkDropsStandard: raw.ink_drops_standard ?? raw.inkDropsStandard ?? 0,
      inkDropsPremium: raw.ink_drops_premium ?? raw.inkDropsPremium ?? 0,
      inkDropsMasterpiece: raw.ink_drops_masterpiece ?? raw.inkDropsMasterpiece ?? 0,
      inkDropsMonthlyAllowance: raw.ink_drops_monthly_allowance ?? raw.inkDropsMonthlyAllowance ?? 0,
      inkDropsBonus: raw.ink_drops_bonus ?? raw.inkDropsBonus ?? 0,
      inkDropsLastReset: raw.ink_drops_last_reset ?? raw.inkDropsLastReset ?? null,
      dailyFluxSpendCents: raw.daily_flux_spend_cents ?? raw.dailyFluxSpendCents ?? 0,
      dailyFluxSpendDate: raw.daily_flux_spend_date ?? raw.dailyFluxSpendDate ?? null,
      downgradedToSvg: !!(raw.downgraded_to_svg ?? raw.downgradedToSvg ?? false),
      downgradedUntil: raw.downgraded_until ?? raw.downgradedUntil ?? null,
      characterSlots: raw.character_slots ?? raw.characterSlots ?? 1,
      activeCharacterId: raw.active_character_id ?? raw.activeCharacterId ?? null,
      isSpectator: !!(raw.is_spectator ?? raw.isSpectator ?? false),
      createdAt: raw.created_at ?? raw.createdAt ?? new Date().toISOString(),
      lastLoginAt: raw.last_login_at ?? raw.lastLoginAt ?? new Date().toISOString(),
    };
  }

  /** Normalize a raw cell row (snake_case jsonb columns -> parsed arrays/objects). */
  private parseCell(cell: any): any {
    return {
      ...cell,
      npcs: typeof cell.npcs === 'string' ? JSON.parse(cell.npcs) : (cell.npcs || []),
      features: typeof cell.features === 'string' ? JSON.parse(cell.features) : (cell.features || []),
      resource_nodes: typeof cell.resource_nodes === 'string' ? JSON.parse(cell.resource_nodes) : (cell.resource_nodes || []),
      canonical_image_url: cell.canonical_image_url ?? null,
      world_tension: cell.world_tension ?? 0,
    };
  }

  async getWallet(playerId: string) {
    return this.walletService.getWallet(playerId);
  }

  getAssetCacheStats() { return this.assetRegistry.getStats(); }
  clearAssetCache() { this.assetRegistry.clearCache(); }
  getBeastAI(): BeastAI { return this.beastAI; }
  getSeclusionHandler(): SeclusionHandler { return this.seclusionHandler; }
  getGlobalOverrides(): GlobalOverrideHandler { return this.globalOverrides; }
  getDungeonRunner(): DungeonRunner { return this.dungeonRunner; }
  getCraftingResolver(): CraftingResolver { return this.crafting; }
  getDeathHandler(): DeathLegacyHandler { return this.deathHandler; }
  getWorldClock(): WorldClock { return this.worldClock; }
  getWalletService(): WalletService { return this.walletService; }
  getSVGComposer(): SVGComposer { return this.svgComposer; }
  getAssetRegistry(): CanonicalAssetRegistry { return this.assetRegistry; }
  getNarrativeDirector(): NarrativeDirector { return this.narrative; }

  /** Delegate to NarrativeDirector so routes can generate the creation sheet. */
  async generateCharacterSheet(conceptDescription: string, realm: string) {
    return this.narrative.generateCharacterSheet(conceptDescription, realm);
  }
}