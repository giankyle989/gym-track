/**
 * Supabase middleware session helper.
 *
 * Call updateSession() at the top of your root middleware.ts before any
 * route-protection logic. It silently refreshes the user's JWT when the
 * access token has expired so that Server Components always receive a valid
 * session cookie, preventing unnecessary logouts on token expiry.
 *
 * Cookie mutations are written to BOTH the outgoing request (so Server
 * Components pick them up in the same render pass) and the outgoing response
 * (so the browser stores the refreshed tokens).
 */

import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';

import type { Database } from '@/lib/types/database';

/**
 * Refreshes the Supabase session cookie and returns the (potentially mutated)
 * NextResponse. Always return the result of this function from middleware —
 * dropping it would discard any Set-Cookie headers written during the refresh.
 *
 * @param request - The incoming NextRequest from the middleware handler.
 * @returns A NextResponse with up-to-date session cookies.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  // Start with a pass-through response. The setAll handler below may rebuild
  // this reference when cookies are written, so we use `let`.
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        /**
         * Read cookies from the incoming request. @supabase/ssr calls this
         * when it needs to inspect the current session state.
         */
        getAll(): Array<{ name: string; value: string }> {
          return request.cookies.getAll();
        },

        /**
         * Write cookies to BOTH the cloned request (so the refreshed session
         * is visible to downstream Server Components in the same pass) and the
         * response (so the browser persists the updated tokens).
         *
         * @supabase/ssr passes the full cookie options (maxAge, path, etc.)
         * so we forward them verbatim to preserve security attributes.
         */
        setAll(
          cookiesToSet: Array<{
            name: string;
            value: string;
            options: Parameters<typeof supabaseResponse.cookies.set>[2];
          }>,
        ): void {
          // Write to the request so the mutated cookies propagate to any
          // Server Component rendered in the same request lifecycle.
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          // Rebuild the response so the request-side mutations are included,
          // then write to the response cookies for the browser.
          supabaseResponse = NextResponse.next({ request });

          cookiesToSet.forEach(({ name, value, options }) => {
            supabaseResponse.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  // Calling getUser() triggers a token refresh when the access token is
  // expired. The result is intentionally unused here — route-protection logic
  // lives in the root middleware.ts, not in this helper.
  //
  // IMPORTANT: do not add route guards inside updateSession; doing so would
  // prevent the cookie-refresh from completing on protected routes and could
  // create redirect loops.
  await supabase.auth.getUser();

  return supabaseResponse;
}
