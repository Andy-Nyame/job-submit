import { createServerClient } from "@supabase/ssr";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { getSupabasePublicConfiguration } from "@/config/env";
import { safeRedirectPath } from "@/domain/auth";

const PROTECTED_PREFIXES = ["/app", "/admin"];

export async function refreshSupabaseSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const protectedPath = PROTECTED_PREFIXES.some(
    (prefix) => request.nextUrl.pathname === prefix || request.nextUrl.pathname.startsWith(`${prefix}/`),
  );

  try {
    const { anonKey, url } = getSupabasePublicConfiguration();
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, options, value } of cookiesToSet) response.cookies.set(name, value, options);
        },
      },
    });
    const { data } = await supabase.auth.getClaims();
    if (!protectedPath || data?.claims?.sub) return response;
  } catch {
    if (!protectedPath) return response;
  }

  const login = request.nextUrl.clone();
  login.pathname = "/login";
  login.search = "";
  login.searchParams.set("next", safeRedirectPath(`${request.nextUrl.pathname}${request.nextUrl.search}`));
  const redirectResponse = NextResponse.redirect(login);
  for (const cookie of response.cookies.getAll()) redirectResponse.cookies.set(cookie);
  return redirectResponse;
}
