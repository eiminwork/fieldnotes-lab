/**
 * Supabase client configuration for The Oracle Engine.
 * Uses @supabase/ssr for browser and @supabase/supabase-js for server.
 */

import { createBrowserClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/**
 * Browser client — reads NEXT_PUBLIC_* variables (safe for client).
 */
export function createSupabaseBrowserClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

/**
 * Server-side client — uses SUPABASE_SERVICE_ROLE_KEY (never exposed).
 */
export function createSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "[Supabase] Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Check .env.local."
    );
  }
  return createClient<Database>(url, key, { auth: { persistSession: false } });
}

let _browserClient: ReturnType<typeof createSupabaseBrowserClient> | null = null;

export function getSupabaseBrowserClient() {
  if (!_browserClient) {
    _browserClient = createSupabaseBrowserClient();
  }
  return _browserClient;
}

/**
 * Helper type for the raw Supabase client (used in API routes).
 */
export type SupabaseServerClient = ReturnType<typeof createSupabaseServerClient>;
export type SupabaseBrowserClient = ReturnType<typeof createSupabaseBrowserClient>;