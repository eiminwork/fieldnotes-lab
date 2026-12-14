import pino from 'pino';
import { v4 as uuid } from 'uuid';

/**
 * Death & Legacy Handler — Section XII, XV, XX
 * 
 * Handles permadeath, legacy creation, heirloom items, legend scrolls,
 * graves, Eternal Library integration, and Twilight Vision processing.
 */

export interface DeathContext {
  character: {
    id: string;
    playerId: string;
    name: string;
    realm: string;
    speciesName: string;
    currentCellId: string;
    titles: string[];
    achievements: any[];
    inventory: { items: any[]; maxSlots: number };
    equippedItems: Record<string, any>;
    storySummary: string;
    age: number;
    lifespan: number;
  };
  causeOfDeath: string;
  lastWords: string | null;
  chosenOption: 'retire' | 'final_quest' | 'accept';
}

export interface LegacyOutput {
  legacyRecordId: string;
  graveId: string;
  finalPanelDescription: string;
  tombstoneText: string;
  heirloomItem: {
    id: string;
    name: string;
    description: string;
    category: string;
    rarity: string;
    equipmentSlot: string;
    visualPrompt: string;
  } | null;
  legendScrolls: Array<{
    id: string;
    name: string;
    description: string;
    taughtCapability: string | null;
  }>;
  annotations: Array<{
    id: string;
    panelId: string;
    text: string;
    authorType: 'oracle' | 'player';
  }>;
}

export class DeathLegacyHandler {
  private logger: pino.Logger;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'DeathLegacyHandler' });
  }

  /**
   * Execute the full death sequence. Section XII & XX.
   */
  async executeDeath(ctx: DeathContext): Promise<LegacyOutput> {
    this.logger.warn({ characterId: ctx.character.id, cause: ctx.causeOfDeath, option: ctx.chosenOption }, 'Executing death legacy');

    // Generate the Last Panel
    const finalPanelDescription = this.generateFinalPanel(ctx);
    
    // Generate tombstone text
    const tombstoneText = this.generateTombstone(ctx);
    
    // Create heirloom from most iconic item
    const heirloomItem = this.createHeirloom(ctx);
    
    // Generate legend scrolls from learned techniques
    const legendScrolls = this.generateLegendScrolls(ctx);
    
    // Generate Oracle annotations for the Eternal Library
    const annotations = this.generateAnnotations(ctx);
    
    // Create legacy record
    const legacyRecordId = uuid();
    const graveId = uuid();

    const legacy = {
      legacyRecordId,
      graveId,
      finalPanelDescription,
      tombstoneText,
      heirloomItem,
      legendScrolls,
      annotations,
    };

    this.logger.info({ characterId: ctx.character.id, legacyRecordId, heirloomCount: legendScrolls.length }, 'Legacy created. The story continues.');
    
    return legacy;
  }

  /**
   * Generate the Last Panel — the final, beautiful panel of the character's manhua.
   * Section XII: "A beautiful Last Panel is generated."
   */
  private generateFinalPanel(ctx: DeathContext): string {
    const tone = ctx.chosenOption === 'retire'
      ? `peaceful sunset, ${ctx.character.name} sitting under an ancient tree, staff in hand, content smile, disciples gathered around, warm golden light`
      : ctx.chosenOption === 'final_quest'
        ? `epic final stand, ${ctx.character.name} facing impossible odds, weapon raised, determined expression, realm-shattering energy, dramatic lighting`
        : `bittersweet acceptance, ${ctx.character.name} dissolving into ink that rises to form a constellation, legacy written in stars, serene expression`;
    
    return `Last Panel of ${ctx.character.name}: ${ctx.character.realm} manhua style, ${tone}, ${ctx.character.speciesName} final moments, emotional, masterwork quality, cinematic composition, ink wash aesthetic`;
  }

  /**
   * Generate a poetic tombstone epitaph.
   */
  private generateTombstone(ctx: DeathContext): string {
    const titles = ctx.character.titles.length > 0 ? ctx.character.titles.join(', ') : 'a wandering soul';
    const ageLine = ctx.character.age > 0 ? `Aged ${ctx.character.age} seasons` : 'Eternal in memory';
    
    const epitaphs = [
      `Here lies ${ctx.character.name}, ${titles}.\n${ageLine}.\n"${ctx.causeOfDeath.substring(0, 80)}"\n— The ink fades, but the story remains.`,
      `In memory of ${ctx.character.name},\n${ctx.character.speciesName} of the ${ctx.character.realm} realm.\n${titles}.\nTheir brush touched eternity.`,
      `${ctx.character.name}\n${titles}\n${ageLine}\nThe brush stilled, but the painting lives on.`,
    ];
    
    return epitaphs[Math.floor(Math.random() * epitaphs.length)];
  }

  /**
   * Create an heirloom from the character's most iconic equipped item.
   * Section XX: "Heirloom Items: unique artifacts passed to the world."
   */
  private createHeirloom(ctx: DeathContext): LegacyOutput['heirloomItem'] {
    const equipped = ctx.character.equippedItems || {};
    const weapon = equipped.weapon || equipped.offHand;
    const body = equipped.body;
    const artifact = equipped.artifact;
    
    // Priority: artifact > weapon > body piece > nothing
    const bestItem = artifact || weapon || body;
    
    if (!bestItem) {
      // Create a heirloom from the character's essence if no items
      return {
        id: uuid(),
        name: `Essence of ${ctx.character.name}`,
        description: `A crystalline shard containing the residual will of ${ctx.character.name}, ${ctx.character.speciesName}. It pulses faintly with ${ctx.character.realm} realm energy.`,
        category: 'artifact',
        rarity: 'legendary',
        equipmentSlot: 'artifact_slot',
        visualPrompt: `${ctx.character.realm} manhua, crystal shard with swirling ink inside, ethereal glow, resting on silk, moody lighting`,
      };
    }

    // Enhance an existing item into an heirloom
    const itemName = typeof bestItem === 'string' ? bestItem : (bestItem.name || bestItem);
    return {
      id: uuid(),
      name: `${itemName} of the Fallen ${ctx.character.speciesName}`,
      description: `Once wielded by ${ctx.character.name}, this ${itemName} carries the weight of their final moments. "${ctx.causeOfDeath.substring(0, 60)}" It hums with latent power, waiting for a worthy successor.`,
      category: 'artifact',
      rarity: 'legendary',
      equipmentSlot: 'artifact_slot',
      visualPrompt: `${ctx.character.realm} manhua, ${itemName} resting on a memorial altar, ${ctx.character.realm} realm energy swirling around it, dramatic lighting, legendary artifact`,
    };
  }

  /**
   * Generate Legend Scrolls — fragments of the character's knowledge.
   * Section XX: "Legend Scrolls: consumable memories that may teach a fragment."
   */
  private generateLegendScrolls(ctx: DeathContext): LegacyOutput['legendScrolls'] {
    const scrolls: LegacyOutput['legendScrolls'] = [];
    
    // Create 1-3 legend scrolls based on the character's achievements
    const scrollCount = Math.min(ctx.character.achievements.length, 3) || 1;
    
    const teachings = [
      `The ${ctx.character.speciesName}'s Resilience`,
      `${ctx.character.name}'s Signature Technique`,
      `Wisdom of the ${ctx.character.realm} realm`,
      `Memory of ${ctx.character.titles[0] || 'the Fallen'}`,
    ];

    for (let i = 0; i < scrollCount; i++) {
      scrolls.push({
        id: uuid(),
        name: `Legend Scroll: ${teachings[i] || teachings[0]}`,
        description: `A fragment of ${ctx.character.name}'s consciousness, crystallized into a scroll. When used, the reader experiences a vision of a pivotal moment and may learn a fragment of their art.`,
        taughtCapability: teachings[i] || null,
      });
    }

    return scrolls;
  }

  /**
   * Generate Oracle annotations for the Eternal Library.
   * Section XVII: "The Eternal Library — every fallen player's manhua, readable as a tome."
   */
  private generateAnnotations(ctx: DeathContext): LegacyOutput['annotations'] {
    return [
      {
        id: uuid(),
        panelId: 'last_panel',
        text: `The Oracle records: ${ctx.character.name} walked the ${ctx.character.realm} realm for ${ctx.character.age} seasons. Their story touched ${ctx.character.achievements.length} milestones. ${ctx.lastWords ? `Last words: "${ctx.lastWords}"` : 'They departed in silence.'}`,
        authorType: 'oracle',
      },
      {
        id: uuid(),
        panelId: 'first_panel',
        text: `Thus began the tale of ${ctx.character.name}, ${ctx.character.speciesName}. From this first brushstroke, a legend was born.`,
        authorType: 'oracle',
      },
      {
        id: uuid(),
        panelId: 'last_panel',
        text: `Cause of passing: ${ctx.causeOfDeath}. The ${ctx.character.realm} realm dims in acknowledgment.`,
        authorType: 'oracle',
      },
    ];
  }

  /**
   * Process the Twilight Vision choice. Section XVIII.
   * Handles what happens when a player chooses their fate at end of life.
   */
  processTwilightChoice(params: {
    character: DeathContext['character'];
    chosenOption: 'retire' | 'final_quest' | 'accept';
  }): {
    deathImminent: boolean;
    extendedLife: boolean;
    lifespanExtension: number;
    fateDescription: string;
  } {
    switch (params.chosenOption) {
      case 'retire':
        return {
          deathImminent: true,
          extendedLife: false,
          lifespanExtension: 0,
          fateDescription: `${params.character.name} retires peacefully, becoming a permanent NPC. Their wisdom will guide future generations.`,
        };
      case 'final_quest':
        return {
          deathImminent: false,
          extendedLife: true,
          lifespanExtension: 20,
          fateDescription: `A mythic quest has been seeded for ${params.character.name}. Success means 20 more seasons. Failure means immediate death.`,
        };
      case 'accept':
        return {
          deathImminent: true,
          extendedLife: false,
          lifespanExtension: 0,
          fateDescription: `${params.character.name} accepts their fate with dignity. A legend's end, but their legacy will echo forever.`,
        };
    }
  }

  /**
   * Generate a story for the Eternal Library Tome view.
   * Section XVII: readable manhua tome.
   */
  generateTomeMetadata(params: {
    characterName: string;
    realm: string;
    speciesName: string;
    causeOfDeath: string;
    titles: string[];
    achievements: any[];
    storySummary: string;
    panelCount: number;
  }): {
    tomeId: string;
    title: string;
    subtitle: string;
    summary: string;
    tags: string[];
  } {
    return {
      tomeId: uuid(),
      title: `The Chronicle of ${params.characterName}`,
      subtitle: `A ${params.speciesName} of the ${params.realm} realm`,
      summary: `${params.storySummary.substring(0, 200)}... This tome contains ${params.panelCount} panels chronicling their journey. Cause of passing: ${params.causeOfDeath.substring(0, 100)}`,
      tags: [
        params.realm,
        ...params.titles,
        'legacy',
        'eternal library',
      ],
    };
  }

  /**
   * Generate a tombstone visual prompt for the Visual Forge.
   */
  generateGraveVisual(params: {
    characterName: string;
    realm: string;
    tombstoneText: string;
    cellName: string;
  }): string {
    return `${params.realm} manhua style, weathered stone grave marker, "${params.characterName}" carved in elegant script, ${params.cellName} background, atmospheric, peaceful, offerings of flowers and incense nearby, soft lighting, memorial shrine`;
  }
}