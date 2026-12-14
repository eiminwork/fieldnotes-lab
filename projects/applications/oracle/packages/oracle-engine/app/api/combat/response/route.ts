import { NextResponse } from 'next/server';
import { createDbClient } from '@/lib/db';
import pino from 'pino';
import { OracleEngine } from '@/src/services/oracle-engine';

const logger = pino({ name: 'CombatResponse' });
const engine = new OracleEngine({ logger });

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { intentId, characterId, actionDescription } = body;
    if (!intentId || !characterId || !actionDescription) {
      return NextResponse.json({ error: 'INVALID_INPUT', message: 'intentId, characterId, and actionDescription are required.' }, { status: 400 });
    }
    const db = createDbClient();
    const combat = await db.query.combat_sessions.findFirst({ where: { id: intentId } });
    if (!combat) return NextResponse.json({ error: 'COMBAT_NOT_FOUND', message: 'Combat session not found.' }, { status: 404 });
    if ((combat as any).phase !== 'intent') return NextResponse.json({ error: 'COMBAT_EXPIRED', message: 'This combat window has expired.' }, { status: 400 });

    let responses: any[] = typeof (combat as any).responses === 'string' ? JSON.parse((combat as any).responses) : ((combat as any).responses || []);
    responses.push({ intentId, characterId, actionDescription, submittedAt: new Date().toISOString() });

    const intents = typeof (combat as any).intents === 'string' ? JSON.parse((combat as any).intents) : (combat as any).intents;
    const aggressor = intents[0]?.characterId || 'unknown';
    const aggressorAction = intents[0]?.actionDescription || 'attacks';

    // Resolve the player's response through the OracleEngine for a narrative panel.
    let panel: any = null;
    try {
      const cellId = (combat as any).cell_id;
      const result = await engine.resolvePlayerAction({
        characterId,
        cellId,
        actionText: actionDescription,
        selectedCapabilityId: null,
        sessionToken: '',
      });
      panel = {
        id: result.panel.id,
        imageUrl: result.panel.imageUrl,
        narrativeText: result.panel.description,
        createdAt: result.panel.timestamp,
      };
    } catch (err: any) {
      logger.warn({ err: err.message, characterId }, 'Engine resolve failed for combat response, proceeding with standard resolution');
    }

    const allActions = [aggressorAction, ...responses.map((r: any) => r.actionDescription)];
    const outcome = Math.random() < 0.5 ? 'aggressor_wins' : 'defenders_hold';
    const synthesisNarrative = `${allActions.join(' | ')}. The clash resolves — ${outcome === 'aggressor_wins' ? 'the aggressor prevails.' : 'the defenders hold.'}`;

    await db.update('combat_sessions').set({
      responses: JSON.stringify(responses),
      phase: 'complete',
      synthesis: JSON.stringify({ outcome, narrative: synthesisNarrative }),
      resolved_at: new Date().toISOString(),
    }).where({ id: intentId });

    return NextResponse.json({
      intentId, outcome, synthesis: synthesisNarrative, message: 'Response registered. Combat resolved.',
      panel,
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'COMBAT_RESPONSE_FAILED', message: err.message }, { status: 500 });
  }
}
