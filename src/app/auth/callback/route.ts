import { NextResponse } from "next/server";

import { safeRedirectPath } from "@/domain/auth";
import { provisionSupabaseUser } from "@/server/auth/session";
import { createServerSupabaseClient } from "@/server/auth/supabase";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (!code) return NextResponse.redirect(new URL("/auth/error?reason=missing-code", url));
  try {
    const supabase = await createServerSupabaseClient({ requireCookieWrites: true });
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) throw error ?? new Error("Missing user");
    await provisionSupabaseUser(data.user);
    return NextResponse.redirect(new URL(safeRedirectPath(url.searchParams.get("next")), url));
  } catch {
    return NextResponse.redirect(new URL("/auth/error?reason=callback", url));
  }
}
