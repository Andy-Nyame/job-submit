"use server";

import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { isRedirectError } from "next/dist/client/components/redirect-error";

import { getSupabasePublicConfiguration } from "@/config/env";
import {
  credentialsSchema,
  emailSchema,
  oauthCallbackUrl,
  registrationSchema,
  resetPasswordSchema,
  safeApplicationOrigin,
  safeRedirectPath,
  validatedOAuthAuthorizeUrl,
} from "@/domain/auth";
import { provisionSupabaseUser } from "@/server/auth/session";
import { createServerSupabaseClient } from "@/server/auth/supabase";

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function appOrigin() {
  return safeApplicationOrigin(process.env.NEXT_PUBLIC_APP_URL);
}

export async function googleOAuthAction(formData: FormData) {
  const next = safeRedirectPath(text(formData, "next"));
  let authorizeUrl: string | null = null;

  try {
    const { url: supabaseOrigin } = getSupabasePublicConfiguration();
    const supabase = await createServerSupabaseClient({ requireCookieWrites: true });
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: oauthCallbackUrl(appOrigin(), next),
        queryParams: { prompt: "select_account" },
        skipBrowserRedirect: true,
      },
    });
    if (!error) authorizeUrl = validatedOAuthAuthorizeUrl(data.url, supabaseOrigin);
  } catch {
    authorizeUrl = null;
  }

  if (!authorizeUrl) redirect(`/login?error=oauth&next=${encodeURIComponent(next)}`);
  redirect(authorizeUrl);
}

export async function loginAction(formData: FormData) {
  const parsed = credentialsSchema.safeParse({ email: text(formData, "email"), password: text(formData, "password") });
  const next = safeRedirectPath(text(formData, "next"));
  if (!parsed.success) redirect(`/login?error=invalid&next=${encodeURIComponent(next)}`);

  try {
    const supabase = await createServerSupabaseClient({ requireCookieWrites: true });
    const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error) {
      await supabase.auth.signOut({ scope: "local" });
      redirect(`/login?error=${isAuthRetryableFetchError(error) ? "unavailable" : "credentials"}&next=${encodeURIComponent(next)}`);
    }
    if (!data.user?.email_confirmed_at) {
      await supabase.auth.signOut({ scope: "local" });
      redirect(`/login?error=${data.user ? "verify" : "credentials"}&next=${encodeURIComponent(next)}`);
    }
    const user = await provisionSupabaseUser(data.user);
    redirect(user.status === "ACTIVE" ? next : "/account-suspended");
  } catch (error) {
    if (isRedirectError(error)) throw error;
    redirect(`/login?error=unavailable&next=${encodeURIComponent(next)}`);
  }
}

export async function signupAction(formData: FormData) {
  const parsed = registrationSchema.safeParse({
    displayName: text(formData, "displayName"),
    email: text(formData, "email"),
    password: text(formData, "password"),
  });
  if (!parsed.success) redirect("/login?mode=signup&error=invalid");

  try {
    const supabase = await createServerSupabaseClient({ requireCookieWrites: true });
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { full_name: parsed.data.displayName },
        emailRedirectTo: `${appOrigin()}/auth/callback`,
      },
    });
    if (error) redirect(`/login?mode=signup&error=${isAuthRetryableFetchError(error) ? "unavailable" : "signup"}`);
    if (!data.user) redirect("/login?mode=signup&error=signup");
    await provisionSupabaseUser(data.user);
    if (!data.session) redirect("/login?status=verify-email");
    redirect("/app");
  } catch (error) {
    if (isRedirectError(error)) throw error;
    redirect("/login?mode=signup&error=unavailable");
  }
}

export async function requestPasswordRecoveryAction(formData: FormData) {
  const parsed = emailSchema.safeParse(text(formData, "email"));
  if (!parsed.success) redirect("/forgot-password?error=invalid");
  try {
    const supabase = await createServerSupabaseClient({ requireCookieWrites: true });
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
      redirectTo: `${appOrigin()}/auth/callback?next=/reset-password`,
    });
    if (error) redirect(`/forgot-password?error=${isAuthRetryableFetchError(error) ? "unavailable" : "request"}`);
    redirect("/forgot-password?status=sent");
  } catch (error) {
    if (isRedirectError(error)) throw error;
    redirect("/forgot-password?error=unavailable");
  }
}

export async function resetPasswordAction(formData: FormData) {
  const parsed = resetPasswordSchema.safeParse({
    confirmation: text(formData, "confirmation"),
    password: text(formData, "password"),
  });
  if (!parsed.success) redirect("/reset-password?error=invalid");
  try {
    const supabase = await createServerSupabaseClient({ requireCookieWrites: true });
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) redirect(`/reset-password?error=${isAuthRetryableFetchError(error) ? "unavailable" : "session"}`);
    redirect("/login?status=password-updated");
  } catch (error) {
    if (isRedirectError(error)) throw error;
    redirect("/reset-password?error=unavailable");
  }
}
