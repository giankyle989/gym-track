/**
 * Supabase server client.
 *
 * Use this client in Server Components, Route Handlers, and Server Actions
 * where the Next.js cookies() API is available. Cookie mutations (set/remove)
 * are forwarded to the browser via Set-Cookie response headers managed by
 * Next.js internally.
 *
 * Do NOT use this in Middleware — use @/lib/supabase/middleware instead,
 * which has access to the NextRequest/NextResponse cookie APIs.
 */

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

import type { Database } from '@/lib/types/database';

/**
 * Returns a typed Supabase server client bound to the current request's
 * cookie store.
 *
 * Must be called inside an async Server Component, Route Handler, or Server
 * Action so that the Next.js cookies() call resolves correctly.
 */
export async function createClient(): Promise<ReturnType<typeof createServerClient<Database>>> {
  // cookies() is async in Next.js 14+ when called from Server Components.
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        /**
         * Read a single cookie by name. Returns undefined when the cookie is
         * absent rather than null so the type aligns with what @supabase/ssr
         * expects.
         */
        get(name: string): string | undefined {
          return cookieStore.get(name)?.value;
        },

        /**
         * Write a cookie. The options type is inferred from @supabase/ssr's
         * CookieOptions so we stay compatible with future SDK updates.
         */
        set(name: string, value: string, options: Parameters<typeof cookieStore.set>[2]): void {
          // cookieStore.set can throw inside middleware / edge functions;
          // silently ignore those environments — session refresh will still
          // be handled by the middleware client.
          try {
            cookieStore.set(name, value, options);
          } catch {
            // Intentional no-op: called from a context where response headers
            // are already sent (e.g. a Server Component triggered mid-stream).
          }
        },

        /**
         * Delete a cookie by setting an empty value with a past expiry.
         * @supabase/ssr calls this when signing out or rotating sessions.
         */
        remove(name: string, options: Parameters<typeof cookieStore.set>[2]): void {
          try {
            cookieStore.set(name, '', options);
          } catch {
            // Same rationale as the set handler above.
          }
        },
      },
    },
  );
}
