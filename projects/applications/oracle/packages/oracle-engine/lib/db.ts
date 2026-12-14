/**
 * Database helper – wraps Supabase client with a query-builder interface
 * that matches what the services expect.
 */
import { createSupabaseServerClient } from './supabase';

export type DbClient = ReturnType<typeof createDbClient>;

type WhereClause = Record<string, unknown>;
type QueryOpts = { where?: WhereClause; limit?: number };

function fromTable(supabase: ReturnType<typeof createSupabaseServerClient>, tableName: string) {
  return supabase.from(tableName);
}

export function createDbClient() {
  const supabase = createSupabaseServerClient();

  const tables = [
    'players', 'characters', 'sessions', 'cells', 'panels', 'items',
    'factions', 'legacy_records', 'graves', 'auction_listings', 'bounties',
    'we_transactions', 'combat_sessions', 'events', 'npcs', 'beasts',
    'companions', 'disciple_relationships', 'parties', 'world_state',
    'ink_drop_transactions', 'manual_progress', 'player_achievements',
    'world_chronicles',
  ];

  const query: Record<string, { findFirst: (opts?: QueryOpts) => Promise<Record<string, unknown> | null>; findMany: (opts?: QueryOpts) => Promise<Record<string, unknown>[]> }> = {};
  for (const tbl of tables) {
    query[tbl] = {
      findFirst: async (opts?: QueryOpts) => {
        const { data } = await fromTable(supabase, tbl)
          .select('*')
          .match((opts?.where || {}) as Record<string, unknown>)
          .limit(1)
          .maybeSingle();
        return data as Record<string, unknown> | null;
      },
      findMany: async (opts?: QueryOpts) => {
        let q = fromTable(supabase, tbl).select('*').match((opts?.where || {}) as Record<string, unknown>);
        if (opts?.limit) q = q.limit(opts.limit);
        const { data } = await q;
        return (data || []) as Record<string, unknown>[];
      },
    };
  }

  return {
    query,
    insert: (table: string | { config?: { name?: string }; _?: { name?: string }; name?: string }) => ({
      values: async (data: Record<string, unknown>) => {
        const name = resolveTableName(table);
        await fromTable(supabase, name).insert(data);
        return data;
      },
    }),
    update: (table: string | { config?: { name?: string }; _?: { name?: string }; name?: string }) => ({
      set: (data: Record<string, unknown>) => ({
        where: async (condition: Record<string, unknown>) => {
          const name = resolveTableName(table);
          await fromTable(supabase, name).update(data).match(condition);
        },
      }),
    }),
    delete: (table: string | { config?: { name?: string }; _?: { name?: string }; name?: string }) => ({
      where: async (condition: Record<string, unknown>) => {
        const name = resolveTableName(table);
        await fromTable(supabase, name).delete().match(condition);
      },
    }),
    execute: async () => [{ '?column?': 1 }],
  };
}

function resolveTableName(table: string | { config?: { name?: string }; _?: { name?: string }; name?: string }): string {
  if (typeof table === 'string') return table;
  if (table?.config?.name) return table.config.name;
  if (table?._?.name) return table._.name;
  if (table?.name && typeof table.name === 'string') return table.name;
  return 'unknown';
}

/**
 * Auto-convert camelCase keys to snake_case for PostgreSQL compatibility.
 */
export function mapToSnakeCase(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    const snakeKey = key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
    result[snakeKey] = value;
  }
  return result;
}

/**
 * Auto-convert snake_case keys from PostgreSQL to camelCase for JS consumption.
 */
export function mapToCamelCase(obj: unknown): unknown {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(mapToCamelCase);
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    const camelKey = key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
    result[camelKey] = value && typeof value === 'object' && !Array.isArray(value) && value !== null
      ? mapToCamelCase(value)
      : value;
  }
  return result;
}