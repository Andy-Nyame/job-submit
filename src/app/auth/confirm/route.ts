import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

import { provisionSupabaseUser } from "@/server/auth/session";
import { createServerSupabaseClient } from "@/server/auth/supabase";

const allowedTypes = new Set<EmailOtpType>(["email", "signup", "recovery"]);

export async function GET(request: Request) {
  const url = new URL(request.url);
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  if (!tokenHash || !type || !allowedTypes.has(type)) return NextResponse.redirect(new URL("/auth/error?reason=confirmation", url));
  try {
    const supabase = await createServerSupabaseClient({ requireCookieWrites: true });
    const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error || !data.user) throw error ?? new Error("Missing user");
    await provisionSupabaseUser(data.user);
    return NextResponse.redirect(new URL(type === "recovery" ? "/reset-password" : "/app", url));
  } catch {
    return NextResponse.redirect(new URL("/auth/error?reason=confirmation", url));
  }
}
