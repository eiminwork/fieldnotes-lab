import { NextResponse } from 'next/server';
import pino from 'pino';
import { createDbClient } from '@/lib/db';
import { OracleEngine } from '@/src/services/oracle-engine';
import type { ComposerInput } from '@/src/services/rendering/svg-composer';

export const dynamic = 'force-dynamic';

const logger = pino({ name: 'DebugSVG' });

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const characterId = searchParams.get('characterId');
    const raw = searchParams.get('raw') === 'true';

    const db = createDbClient();
    const engine = new OracleEngine({ logger });

    if (characterId) {
      const character = await engine.getCharacter(characterId);
      if (!character) {
        return NextResponse.json({ error: 'Character not found' }, { status: 404 });
      }

      const cell = await engine.getCell(character.current_cell_id);
      const gameTime = engine.getWorldClock().getGameTime();
      const currentHour = gameTime.currentHour || 12;
      const timeOfDay = currentHour < 6 ? 'dawn' : currentHour < 12 ? 'morning' : currentHour < 18 ? 'afternoon' : currentHour < 21 ? 'dusk' : 'midnight';

      const composer = engine.getSVGComposer();
      const registry = engine.getAssetRegistry();

      const composerInput: ComposerInput = {
        characterId,
        realm: character.realm,
        pose: 'idle_front',
        equipment: [],
        locationId: character.current_cell_id,
        terrain: cell.terrain || 'plains',
        timeOfDay,
        traits: character.innateTraits || [],
        species: character.species?.name,
        appearanceDescription: character.appearance?.baseDescription,
        caption: 'Debug panel — character inspection',
        width: 768,
        height: 1024,
        liveTrace: true,
      };

      const output = composer.compose(composerInput);

      if (raw) {
        const registry = engine.getAssetRegistry();
        const poseSvg = registry.generatePoseVariant(characterId, 'idle_front', character.realm, {
          species: character.species?.name,
          traits: character.innateTraits || [],
          appearanceDescription: character.appearance?.baseDescription,
        });
        const bgSvg = registry.generateLocationBackground(character.current_cell_id, character.realm, cell.terrain || 'plains', timeOfDay);

        return new Response(`
<!DOCTYPE html>
<html>
<head><title>SVG Debug — ${characterId.substring(0, 8)}</title>
<style>
  body { background: #111; color: #ccc; font-family: monospace; padding: 16px; }
  h1 { color: #c4a747; }
  .panel { border: 1px solid #444; margin: 16px 0; }
  .section { margin: 24px 0; }
  .section h2 { color: #7b5ea7; font-size: 14px; }
  pre { background: #1a1a1a; padding: 8px; border-radius: 4px; overflow-x: auto; font-size: 11px; max-height: 400px; }
  img { max-width: 300px; border: 1px solid #333; }
</style>
</head>
<body>
  <h1>SVG Debug: ${characterId.substring(0, 8)}</h1>
  <div class="section">
    <h2>Composed Panel (${output.layersUsed} layers, ${output.generationTime}ms)</h2>
    <img src="${output.imageUrl}" />
    <p>Data URL length: ${output.imageUrl.length} chars</p>
    <p>Base64 size: ${output.imageUrl.replace('data:image/svg+xml;base64,', '').length} bytes</p>
  </div>
  <div class="section">
    <h2>Character Pose SVG</h2>
    <pre>${poseSvg.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>
  </div>
  <div class="section">
    <h2>Location Background SVG</h2>
    <pre>${bgSvg.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>
  </div>
  <div class="section">
    <h2>Composed Panel SVG (raw)</h2>
    <pre>${Buffer.from(output.imageUrl.replace('data:image/svg+xml;base64,', ''), 'base64').toString('utf-8').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>
  </div>
</body>
</html>`, {
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      }

      return NextResponse.json({
        characterId,
        realm: character.realm,
        cell: character.current_cell_id,
        terrain: cell.terrain,
        timeOfDay,
        imageUrl: output.imageUrl,
        dataUrlLength: output.imageUrl.length,
        base64Size: output.imageUrl.replace('data:image/svg+xml;base64,', '').length,
        layersUsed: output.layersUsed,
        generationTime: output.generationTime,
        provider: output.provider,
        cacheStats: registry.getStats(),
      });
    }

    const cacheStats = engine.getAssetCacheStats();
    return NextResponse.json({
      status: 'ok',
      cacheStats,
      usage: 'Add ?characterId=<id> to inspect a character\'s SVG panel. Add &raw=true for HTML view.',
    });
  } catch (error: any) {
    logger.error({ err: error }, 'Debug SVG error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}