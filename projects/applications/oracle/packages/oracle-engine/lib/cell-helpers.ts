import type { Cell } from "./types";
import { parseCellCoords } from "./types";

const REALM_LABELS: Record<string, string> = {
  murim: "Murim",
  magic: "Magic",
  modern: "Modern",
};

/**
 * Extract realm name from a cell ID prefix (e.g. "M-0,0" → "murim").
 */
export function realmFromCellId(cellId: string): string {
  const prefix = cellId.charAt(0).toLowerCase();
  if (prefix === 'm') return 'murim';
  if (prefix === 'a') return 'magic';
  if (prefix === 'n') return 'modern';
  return 'murim';
}

/**
 * Get a human-readable display name for a cell based on its coordinates.
 * Returns cell.name if found, otherwise "Realm: (x, y)".
 */
export function getCellDisplayName(
  cells: Cell[],
  x: number,
  y: number,
  realm?: string
): string {
  const cell = cells.find((c) => c.x === x && c.y === y);
  if (cell && cell.name) return cell.name;
  const label = realm ? (REALM_LABELS[realm] || realm) : "Unknown";
  return `${label}: (${x}, ${y})`;
}

/**
 * Convert a DB cell row to the client-facing Cell type.
 * DB columns are snake_case; parses x,y from cell ID.
 */
export function dbCellToClient(cell: Record<string, any>): Cell {
  const coords = parseCellCoords(cell.id || '');
  return {
    id: cell.id,
    x: coords.x,
    y: coords.y,
    name: cell.name || 'Unknown Territory',
    realm: cell.realm || 'murim',
    terrain: cell.terrain || 'plains',
    description: cell.description || 'Unexplored territory',
    imageUrl: cell.map_tile_url || null,
    canonicalImageUrl: cell.canonical_image_url || null,
    createdAt: cell.created_at || cell.updated_at || new Date().toISOString(),
    playerCount: cell.playerCount ?? undefined,
    panelCount: cell.panelCount ?? undefined,
  };
}

/**
 * Convert a DB panel row to the client-facing Panel type.
 * Maps snake_case DB columns to camelCase client fields.
 */
export function dbPanelToClient(p: Record<string, any>, playerNames?: Record<string, string>): import('./types').Panel {
  let speechBubbles: import('./types').SpeechBubble[] = [];
  try {
    if (typeof p.perspectives === 'string') {
      speechBubbles = JSON.parse(p.perspectives);
    } else if (p.perspectives && Array.isArray(p.perspectives)) {
      speechBubbles = p.perspectives;
    }
  } catch { /* ignore parse errors */ }

  return {
    id: p.id,
    imageUrl: p.image_url || '',
    narrativeText: p.description || p.narrative_text || '',
    speechBubbles,
    createdAt: p.timestamp || p.created_at || new Date().toISOString(),
    sequence: p.sequence || 0,
    isConsistent: p.is_consistent ?? true,
    playerId: p.player_id || p.characterId || undefined,
    playerName: (playerNames ? playerNames[p.player_id || p.characterId] : undefined) || 'Unknown Cultivator',
    playerAnchorImage: undefined,
  };
}