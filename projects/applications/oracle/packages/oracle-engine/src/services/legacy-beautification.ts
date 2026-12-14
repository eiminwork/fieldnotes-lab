/**
 * LegacyBeautification — v2.0
 * 
 * After a character dies, the player can pay to "beautify" their legacy by
 * converting all SVG-composed panels in their history to full Flux panels.
 * 
 * Business model:
 *   - Each SVG panel cost the player $0.001
 *   - Each Flux panel costs $0.08 to generate
 *   - The upgrade cost is: (Flux cost - already-paid SVG cost) + profit margin
 *   - Profit margin: 50%
 *   - Per-panel upgrade: $0.079 + 50% = $0.1185 → price at $0.12
 *   - So a character with 200 SVG panels → $24 upgrade
 * 
 * This creates a meaningful "premium memorial" monetization path
 * without feeling extractive — the player is preserving their story.
 */

import pino from 'pino';
import { createDbClient, type DbClient } from '@/lib/db';
import { VisualForge } from './visual-forge';
import type { VisualForgeInput } from './visual-forge';

/** Cost to upgrade one SVG panel to Flux */
const SVG_TO_FLUX_UPGRADE_COST_CENTS = 12; // $0.12 — our cost $0.079 + 50% margin

export interface BeautificationQuote {
  totalPanels: number;
  svgPanels: number;
  alreadyFluxPanels: number;
  costPerPanelCents: number;
  totalCostCents: number;
  totalCostDollars: string;
}

export interface BeautificationResult {
  upgraded: number;
  failed: number;
  totalCostCents: number;
  completedAt: string;
}

export class LegacyBeautification {
  private logger: pino.Logger;
  private db: DbClient;
  private visualForge: VisualForge;

  constructor(logger: pino.Logger, visualForge: VisualForge) {
    this.logger = logger.child({ service: 'LegacyBeautification' });
    this.db = createDbClient();
    this.visualForge = visualForge;
  }

  /**
   * Get a quote for beautifying a deceased character's SVG panels.
   */
  async getQuote(characterId: string): Promise<BeautificationQuote | null> {
    const character = await this.db.query.characters.findFirst({ where: { id: characterId } });
    if (!character) return null;
    if (character.is_alive) return null; // Only for dead characters

    const panels = await this.db.query.panels.findMany({ where: { characterId } });
    if (!panels || panels.length === 0) return null;

    // Categorize panels
    const svgPanels = panels.filter((p: any) => 
      p.imageUrl?.startsWith('data:image/svg') || 
      p.tags?.includes('svg-composer') ||
      !p.imageUrl?.startsWith('http')
    );
    const fluxPanels = panels.filter((p: any) => 
      p.imageUrl?.startsWith('http')
    );

    const totalCostCents = svgPanels.length * SVG_TO_FLUX_UPGRADE_COST_CENTS;

    return {
      totalPanels: panels.length,
      svgPanels: svgPanels.length,
      alreadyFluxPanels: fluxPanels.length,
      costPerPanelCents: SVG_TO_FLUX_UPGRADE_COST_CENTS,
      totalCostCents,
      totalCostDollars: (totalCostCents / 100).toFixed(2),
    };
  }

  /**
   * Execute beautification — regenerate all SVG panels as Flux images.
   * Charges the player per upgraded panel.
   * 
   * This is intentionally expensive (API calls per panel) so it's a premium feature.
   */
  async beautify(params: {
    characterId: string;
    playerId: string;
    callbackUrl?: string; // Webhook for async notification when done
  }): Promise<{ quote: BeautificationQuote; result: BeautificationResult }> {
    const { characterId, playerId } = params;

    const character = await this.db.query.characters.findFirst({ where: { id: characterId } });
    if (!character) throw new Error('CHARACTER_NOT_FOUND');
    if (character.is_alive) throw new Error('CHARACTER_MUST_BE_DECEASED');

    const quote = await this.getQuote(characterId);
    if (!quote || quote.svgPanels === 0) {
      throw new Error('NO_SVG_PANELS_TO_UPGRADE');
    }

    // Check player has enough ink drops (standard or premium)
    const player = await this.db.query.players.findFirst({ where: { id: playerId } });
    if (!player) throw new Error('PLAYER_NOT_FOUND');

    const totalCostDrops = quote.totalCostCents; // 1 cent = 1 drop equivalent
    const availableDrops = (player.inkDropsStandard || 0) + (player.inkDropsPremium || 0);
    if (availableDrops < totalCostDrops) {
      throw new Error(`INSUFFICIENT_DROPS: Need ${totalCostDrops} drops, have ${availableDrops}`);
    }

    // Get the SVG panels
    const allPanels = await this.db.query.panels.findMany({ where: { characterId } });
    const svgPanels = allPanels.filter((p: any) => 
      p.imageUrl?.startsWith('data:image/svg') || 
      !p.imageUrl?.startsWith('http')
    );

    let upgraded = 0;
    let failed = 0;

    // Deduct cost first (standard drops)
    const newStandard = Math.max(0, (player.inkDropsStandard || 0) - totalCostDrops);
    await this.db.update('players').set({
      inkDropsStandard: newStandard,
      inkDrops: newStandard,
    }).where({ id: playerId });

    // Log the transaction
    await this.db.insert('ink_drop_transactions').values({
      id: `beautify_${characterId}_${Date.now()}`,
      playerId,
      amount: -totalCostDrops,
      reason: 'legacy_beautification',
      panelId: null,
      previousBalance: player.inkDrops || 0,
      newBalance: newStandard,
      timestamp: new Date().toISOString(),
    });

    // Process panels sequentially (to not overwhelm the API)
    for (const panel of svgPanels) {
      try {
        const panelData = panel as any;
        const description = panelData.description || 'A memory from a past life';
        const tags = typeof panelData.tags === 'string' ? JSON.parse(panelData.tags) : (panelData.tags || []);
        const mood = tags[0] || 'nostalgic';
        const realm = character.realm || 'murim';

        const input: VisualForgeInput = {
          prompt: `Legacy panel: ${description}. A memorial scene rendered in ${realm} manhua style. Ethereal, faded, like a treasured memory.`,
          realm: realm as any,
          mood,
          width: 768,
          height: 1024,
          steps: 28,
        };

        const result = await this.visualForge.generatePanel(input);

        // Update the panel with the new Flux image
        await this.db.update('panels').set({
          imageUrl: result.imageUrl,
          thumbnailUrl: result.thumbnailUrl,
          // Tag it as beautified so we know it was upgraded
          tags: JSON.stringify([...tags, 'beautified']),
        }).where({ id: panelData.id });

        upgraded++;
        this.logger.info({ panelId: panelData.id, sequence: panelData.sequence }, 'Panel beautified');
      } catch (err) {
        failed++;
        this.logger.error({ err, panelId: (panel as any).id }, 'Panel beautification failed');
      }
    }

    this.logger.info({ characterId, upgraded, failed, totalCostCents: quote.totalCostCents }, 'Legacy beautification complete');

    return {
      quote,
      result: {
        upgraded,
        failed,
        totalCostCents: quote.totalCostCents,
        completedAt: new Date().toISOString(),
      },
    };
  }

  /**
   * Static cost data for frontend display
   */
  static getCostInfo() {
    return {
      svgOriginalCost: 0.001,
      fluxReplacementCost: 0.08,
      upgradeCostPerPanelCents: SVG_TO_FLUX_UPGRADE_COST_CENTS,
      upgradeCostPerPanelDollars: (SVG_TO_FLUX_UPGRADE_COST_CENTS / 100).toFixed(2),
      profitMarginPercent: 50,
    };
  }
}