import { NextResponse } from "next/server";

import { oauthCallbackError, safeRedirectPath } from "@/domain/auth";
import { provisionSupabaseUser } from "@/server/auth/session";
import { createServerSupabaseClient } from "@/server/auth/supabase";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = safeRedirectPath(url.searchParams.get("next"));
  const callbackError = oauthCallbackError(url.searchParams);
  if (callbackError) {
    const login = new URL("/login", url);
    login.searchParams.set("error", callbackError);
    login.searchParams.set("next", next);
    return NextResponse.redirect(login);
  }
  const code = url.searchParams.get("code");
  if (!code) {
    const login = new URL("/login", url);
    login.searchParams.set("error", "oauth");
    login.searchParams.set("next", next);
    return NextResponse.redirect(login);
  }
  try {
    const supabase = await createServerSupabaseClient({ requireCookieWrites: true });
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) throw error ?? new Error("Missing user");
    await provisionSupabaseUser(data.user);
    return NextResponse.redirect(new URL(next, url));
  } catch {
    const login = new URL("/login", url);
    login.searchParams.set("error", "oauth");
    login.searchParams.set("next", next);
    return NextResponse.redirect(login);
  }
}
