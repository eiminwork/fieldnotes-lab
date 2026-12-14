/**
 * IdeaRoulette — v2.0
 * 
 * "The Anti-Empty-Text-Box"
 * 
 * When a player clicks "🎲 Roll" instead of typing, the Oracle Engine:
 * 1. Queries the current canonical state (Location, recent events, nearby beasts/NPCs)
 * 2. Generates 3 distinct, narratively-sound action suggestions
 * 3. The player selects one, triggering the standard panel generation pipeline
 * 
 * Uses NarrativeDirector.generateActionWheel() for context-aware suggestions
 * that change based on the actual character and cell state.
 */

import pino from 'pino';
import { NarrativeDirector } from '@/src/services/narrative-director';
import { createDbClient, type DbClient } from '@/lib/db';

export interface RollResult {
  suggestions: string[];
  context: {
    locationName: string;
    recentEvent: string;
    nearbyCharacter: string;
  };
}

export class IdeaRoulette {
  private logger: pino.Logger;
  private db: DbClient;
  private narrative: NarrativeDirector;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'IdeaRoulette' });
    this.db = createDbClient();
    this.narrative = new NarrativeDirector(logger);
  }

  /**
   * Generate 3 distinct action suggestions based on current canonical state.
   * Uses the NarrativeDirector which has realm-specific, context-aware generation
   * with both Tokenmix LLM and rich local fallback.
   */
  async roll(params: {
    characterId: string;
    cellId: string;
    realm: string;
    /** Seed for deterministic rotation — usually panel count or timestamp */
    rollSeed: number;
  }): Promise<RollResult> {
    const { characterId, cellId, realm, rollSeed } = params;

    // 1. Get current state
    const character = await this.db.query.characters.findFirst({ where: { id: characterId } });
    const cell = await this.db.query.cells.findFirst({ where: { id: cellId } });

    const locationName = cell?.name || 'this ancient place';
    
    // 2. Get nearby NPC/beast names for context
    const npcs = typeof cell?.npcs === 'string' ? JSON.parse(cell.npcs) : (cell?.npcs || []);
    const characterNames = npcs.map((n: any) => n.name || '').filter(Boolean);
    const nearbyCharacter = characterNames.length > 0 
      ? characterNames[Math.abs(rollSeed) % characterNames.length] 
      : 'a mysterious figure';

    // 3. Get recent event for context
    const recentPanels = await this.db.query.panels.findMany({
      where: { character_id: characterId },
      limit: 3,
    });
    const recentEvent = recentPanels.length > 0
      ? (recentPanels[recentPanels.length - 1] as any)?.description?.substring(0, 60) || 'the story unfolds'
      : 'a new beginning';

    // 4. Use NarrativeDirector to generate context-aware suggestions
    //    This is much richer than static templates — it uses realm-specific
    //    action pools with randomization, and optionally calls Tokenmix LLM
    const cellDescription = cell?.description || 'An unknown place';
    const suggestions = await this.narrative.generateActionWheel(
      character || { name: 'The Wanderer', realm },
      cellDescription,
    );

    // 5. Ensure we have 3 suggestions and add some context-awareness
    const finalSuggestions: string[] = [];
    for (let i = 0; i < 3 && i < suggestions.length; i++) {
      let suggestion = suggestions[i];
      // Mix in nearby character if present and suggestion doesn't mention them
      if (nearbyCharacter && nearbyCharacter !== 'a mysterious figure' && Math.random() > 0.6) {
        suggestion = `${suggestion}, joined by ${nearbyCharacter}`;
      }
      finalSuggestions.push(suggestion);
    }

    // Fill if we got fewer than 3
    while (finalSuggestions.length < 3) {
      const fallbacks: Record<string, string[]> = {
        murim: ['Practice your brush-stroke techniques', 'Observe the flow of Qi in the environment', 'Listen to the whispers on the wind'],
        magic: ['Trace the arcane currents in the air', 'Commune with the ambient mana', 'Study the runic patterns nearby'],
        modern: ['Scan the local data network', 'Survey the area for points of interest', 'Access the nearest terminal for intel'],
      };
      const pool = fallbacks[realm] || fallbacks.murim;
      finalSuggestions.push(pool[finalSuggestions.length % pool.length]);
    }

    this.logger.debug({ characterId, cellId, suggestions: finalSuggestions }, 'IdeaRoulette rolled');

    return {
      suggestions: finalSuggestions,
      context: {
        locationName,
        recentEvent,
        nearbyCharacter,
      },
    };
  }

  /**
   * Get the marginal cost of an IdeaRoulette roll.
   * The roll itself is free — the cost is incurred when the player
   * selects a suggestion and triggers panel generation.
   */
  static getMarginalCost(): number {
    return 0; // Free — cost is deferred to panel generation
  }
}