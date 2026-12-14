import { NextResponse } from 'next/server';
import pino from 'pino';
import { OracleEngine } from '@/src/services/oracle-engine';

export const dynamic = 'force-dynamic';

const logger = pino({ name: 'DebugCache' });

export async function POST() {
  try {
    const engine = new OracleEngine({ logger });
    const before = engine.getAssetCacheStats();
    engine.clearAssetCache();
    const after = engine.getAssetCacheStats();
    logger.info({ before, after }, 'Asset cache cleared via API');
    return NextResponse.json({
      success: true,
      before,
      after,
      message: 'Asset registry cache cleared. New characters will generate fresh SVGs.',
    });
  } catch (error: any) {
    logger.error({ err: error }, 'Cache clear error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}