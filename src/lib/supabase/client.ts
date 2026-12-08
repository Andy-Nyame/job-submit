"use client";

import { createBrowserClient } from "@supabase/ssr";

import { getSupabasePublicConfiguration } from "@/config/env";

export function createBrowserSupabaseClient() {
  const { anonKey, url } = getSupabasePublicConfiguration();
  return createBrowserClient(url, anonKey);
}
