"use server";

import { redirect } from "next/navigation";

import { createServerSupabaseClient } from "@/server/auth/supabase";

export async function logoutAction() {
  const supabase = await createServerSupabaseClient({ requireCookieWrites: true });
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login?status=signed-out");
}
