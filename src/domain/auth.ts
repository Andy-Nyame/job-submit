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
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}
