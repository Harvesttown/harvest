import "server-only";
import type { Database } from "@harvesttown/db";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { supabasePublishableKey, supabaseUrl } from "../env";

/**
 * Supabase client for Server Components and Server Actions, acting as the
 * logged-in user (from the session cookie). Row level security applies.
 * Create a new one per request.
 */
export async function createClient() {
  const cookieStore = await cookies();
  // The Supabase client reads the clock (session expiry). With partial
  // prefetching, Next.js may prerender after cookies() resolves and refuses
  // clock reads there, so everything after this point runs per request.
  await io();

  return createServerClient<Database>(supabaseUrl(), supabasePublishableKey(), {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components can't set cookies. That's fine: the proxy
          // refreshes the session on every request.
        }
      },
    },
  });
}
