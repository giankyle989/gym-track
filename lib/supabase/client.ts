/**
 * Supabase browser client.
 *
 * Use this client in Client Components ('use client') and browser-only
 * contexts. It reads cookies via the browser's native document.cookie API
 * and is safe to instantiate multiple times — @supabase/ssr deduplicates
 * the underlying GoTrue client automatically.
 *
 * Never use this client in Server Components, Route Handlers, or Middleware;
 * use the server client from @/lib/supabase/server instead.
 */

import { createBrowserClient } from '@supabase/ssr';

import type { Database } from '@/lib/types/database';

/**
 * Returns a typed Supabase browser client.
 *
 * Env vars are validated at build time via Next.js; if they are missing the
 * app will throw during initialisation rather than at the point of first use.
 */
export function createClient(): ReturnType<typeof createBrowserClient<Database>> {
  return createBrowserClient<Database>(
    // Non-null assertions are safe: Next.js enforces NEXT_PUBLIC_ vars at
    // build time and the app cannot function without them.
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
