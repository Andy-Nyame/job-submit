import { z } from "zod";

export const ADMIN_EMAIL = "nyameandy8@gmail.com";

export const credentialsSchema = z.object({
  email: z.email("Enter a valid email address.").max(320).transform((value) => value.trim().toLowerCase()),
  password: z.string().min(8, "Password must be at least 8 characters.").max(200),
});

export const registrationSchema = credentialsSchema.extend({
  displayName: z.string().trim().min(2, "Enter at least two characters.").max(120),
});

export const emailSchema = z.email("Enter a valid email address.").max(320).transform((value) => value.trim().toLowerCase());

export const resetPasswordSchema = z.object({
  password: z.string().min(8, "Password must be at least 8 characters.").max(200),
  confirmation: z.string(),
}).refine(({ confirmation, password }) => confirmation === password, {
  message: "Passwords do not match.",
  path: ["confirmation"],
});

export function roleForVerifiedIdentity(email: string, emailVerified: boolean) {
  return emailVerified && email.trim().toLowerCase() === ADMIN_EMAIL ? "ADMIN" as const : "USER" as const;
}

export function safeRedirectPath(value: unknown, fallback = "/app") {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  try {
    const base = new URL("https://myexamprep.local");
    const redirect = new URL(value, base);
    return redirect.origin === base.origin ? `${redirect.pathname}${redirect.search}${redirect.hash}` : fallback;
  } catch {
    return fallback;
  }
}

export function safeApplicationOrigin(value: unknown, fallback = "http://127.0.0.1:3000") {
  if (typeof value !== "string" || !value.trim()) return fallback;
  try {
    const url = new URL(value);
    const isLocal = url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname);
    return url.protocol === "https:" || isLocal ? url.origin : fallback;
  } catch {
    return fallback;
  }
}

export function oauthCallbackUrl(origin: string, next: unknown) {
  const callback = new URL("/auth/callback", safeApplicationOrigin(origin));
  callback.searchParams.set("next", safeRedirectPath(next));
  return callback.toString();
}

export function oauthCallbackError(searchParams: URLSearchParams) {
  const error = searchParams.get("error");
  const errorCode = searchParams.get("error_code");
  if (!error && !errorCode) return null;
  return error === "access_denied" || errorCode === "access_denied" ? "oauth-cancelled" : "oauth";
}

export function validatedOAuthAuthorizeUrl(value: unknown, supabaseOrigin: string) {
  if (typeof value !== "string") return null;
  try {
    const authorizeUrl = new URL(value);
    const expectedOrigin = new URL(supabaseOrigin).origin;
    return authorizeUrl.protocol === "https:" && authorizeUrl.origin === expectedOrigin ? authorizeUrl.toString() : null;
  } catch {
    return null;
  }
}
