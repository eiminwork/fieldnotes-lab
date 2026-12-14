import { NextResponse } from 'next/server';
import { v4 as uuid } from 'uuid';
import pino from 'pino';
import { createDbClient } from '@/lib/db';
import { BeastAI } from '@/src/services/support-services';
import { OracleEngine } from '@/src/services/oracle-engine';

const logger = pino({ name: 'CombatIntent' });
const engine = new OracleEngine({ logger });

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { characterId, cellId, mode, actionDescription, targetPlayerIds, targetCreatureIds } = body;
    if (!characterId || !cellId || !actionDescription) {
      return NextResponse.json({ error: 'INVALID_INPUT', message: 'characterId, cellId, and actionDescription are required.' }, { status: 400 });
    }

    const db = createDbClient();
    const intentId = uuid();

    // Resolve the player's action through the OracleEngine (SmartRouter +
    // WalletService + SVGComposer). This produces a manhua panel with the
    // combat action, routed through the appropriate tier.
    let playerPanel: any = null;
    try {
      const result = await engine.resolvePlayerAction({
        characterId,
        cellId,
        actionText: actionDescription,
        selectedCapabilityId: null,
        sessionToken: '',
        forcePremium: !!body.forcePremium,
        forceMasterpiece: !!body.forceMasterpiece,
        isRoulette: !!body.isRoulette,
      });
      playerPanel = {
        id: result.panel.id,
        imageUrl: result.panel.imageUrl,
        narrativeText: result.panel.description,
        createdAt: result.panel.timestamp,
        sequence: result.panel.sequence,
        tier: result.routing.tier,
        marginalCost: result.routing.marginalCost,
      };
    } catch (err: any) {
      logger.warn({ err: err.message, characterId }, 'Engine resolve failed for combat intent, proceeding with beast-only resolution');
    }

    // If targeting creatures (PvE), generate beast response
    let beastAction: string | null = null;
    let beastPanel: any = null;
    if (targetCreatureIds && targetCreatureIds.length > 0) {
      try {
        const beast = await db.query.beasts.findFirst({ where: { id: targetCreatureIds[0] } });
        if (beast) {
          const beastAI = new BeastAI(pino({ level: 'warn' }));
          beastAction = await beastAI.selectBeastAction({
            name: (beast as any).name,
            species: (beast as any).species || 'creature',
            behaviorProfile: (beast as any).behavior_pattern || 'territorial',
            capabilities: (beast as any).combat_profile ? (typeof (beast as any).combat_profile === 'string' ? JSON.parse((beast as any).combat_profile).capabilities || [] : (beast as any).combat_profile.capabilities || []) : [],
            currentState: typeof (beast as any).current_state === 'string' ? JSON.parse((beast as any).current_state) : ((beast as any).current_state || []),
            playerActions: [actionDescription],
            environment: cellId,
          });
        }
      } catch { /* fall through */ }
    }

    const participants = [
      { characterId, type: 'player', isAggressor: true },
      ...(targetPlayerIds || []).map((id: string) => ({ characterId: id, type: 'player', isAggressor: false })),
      ...(targetCreatureIds || []).map((id: string) => ({ characterId: id, type: 'beast', isAggressor: false })),
    ];

    const intents = [{ id: intentId, characterId, actionDescription, submittedAt: new Date().toISOString() }];
    if (beastAction) {
      intents.push({ id: uuid(), characterId: targetCreatureIds[0], actionDescription: beastAction, submittedAt: new Date().toISOString() });
    }

    const combat = {
      id: intentId, cell_id: cellId, mode: mode || 'duel', phase: beastAction ? 'complete' : 'intent',
      participants: JSON.stringify(participants),
      intents: JSON.stringify(intents),
      responses: JSON.stringify([]),
      synthesis: beastAction ? JSON.stringify({ outcome: 'pending', narrative: `Combat initiated: ${actionDescription} vs ${beastAction}` }) : null,
      started_at: new Date().toISOString(),
      resolved_at: beastAction ? new Date().toISOString() : null,
    };
    await db.insert('combat_sessions').values(combat);

    return NextResponse.json({
      intentId,
      message: beastAction ? 'Combat resolved with beast.' : 'Combat intent registered.',
      intent: { id: intentId, cellId, mode: mode || 'duel', actionDescription, targetPlayerIds, targetCreatureIds, beastAction, submittedAt: new Date().toISOString() },
      playerPanel,
    }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: 'COMBAT_INTENT_FAILED', message: err.message }, { status: 500 });
  }
}