function configured(name: string) {
  const value = process.env[name]?.trim();
  return value ? value : null;
}

export interface SupabasePublicConfiguration {
  url: string;
  anonKey: string;
}

export function getSupabasePublicConfiguration(): SupabasePublicConfiguration {
  const url = configured("NEXT_PUBLIC_SUPABASE_URL");
  const anonKey = configured("NEXT_PUBLIC_SUPABASE_ANON_KEY");

  if (!url || !anonKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are required.",
    );
  }

  const parsedUrl = new URL(url);
  if (parsedUrl.protocol !== "https:") {
    throw new Error("Supabase Auth must use an HTTPS endpoint.");
  }

  return { anonKey, url: parsedUrl.origin };
}

export function isAuthenticationConfigured() {
  try {
    getSupabasePublicConfiguration();
    return true;
  } catch {
    return false;
  }
}

export function isDocumentStorageConfigured() {
  return Boolean(configured("BLOB_READ_WRITE_TOKEN"));
}
