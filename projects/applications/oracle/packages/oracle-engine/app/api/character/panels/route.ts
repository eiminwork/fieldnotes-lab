import { NextResponse } from 'next/server';
import { createDbClient } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const characterId = searchParams.get('characterId');
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    if (!characterId) {
      return NextResponse.json({ error: 'characterId is required' }, { status: 400 });
    }

    const db = createDbClient();
    const panels = await db.query.panels.findMany({ where: { character_id: characterId }, limit });

    const mappedPanels = (panels || []).map((p: any) => ({
      id: p.id,
      imageUrl: p.image_url,
      narrativeText: p.description || p.narrative_text,
      sequence: p.sequence || p.sequence_number,
      significance: p.significance,
      isPublic: p.is_public,
      createdAt: p.timestamp || p.created_at,
      cellId: p.cell_id,
      tags: typeof p.tags === 'string' ? JSON.parse(p.tags) : (p.tags || []),
    }));

    return NextResponse.json({
      success: true,
      data: {
        panels: mappedPanels,
        total: mappedPanels.length,
        limit,
        offset,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'FAILED', message: err.message }, { status: 500 });
  }
}