import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { getSupabasePublicConfiguration } from "@/config/env";

export async function createServerSupabaseClient(options: { requireCookieWrites?: boolean } = {}) {
  const cookieStore = await cookies();
  const { anonKey, url } = getSupabasePublicConfiguration();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, options: cookieOptions, value } of cookiesToSet) {
            cookieStore.set(name, value, cookieOptions);
          }
        } catch (error) {
          if (options.requireCookieWrites) throw error;
          // Server Components cannot set cookies. src/proxy.ts refreshes them.
        }
      },
    },
  });
}
