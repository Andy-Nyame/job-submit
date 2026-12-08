import "server-only";

import type { User as SupabaseUser } from "@supabase/supabase-js";
import { cache } from "react";
import { redirect } from "next/navigation";

import { roleForVerifiedIdentity } from "@/domain/auth";
import { prisma } from "@/server/db/prisma";

import { createServerSupabaseClient } from "./supabase";

export interface AuthenticatedUser {
  id: string;
  authUserId: string;
  displayName: string;
  email: string;
  emailVerifiedAt: Date;
  role: "USER" | "ADMIN";
  status: "ACTIVE" | "SUSPENDED";
}

function identityFromSupabase(user: SupabaseUser) {
  const email = user.email?.trim().toLowerCase();
  if (!email) throw new Error("The authenticated identity has no email address.");
  const displayName = [user.user_metadata.full_name, user.user_metadata.name]
    .find((value) => typeof value === "string" && value.trim())?.trim().slice(0, 120) ?? "Student";
  return {
    authUserId: user.id,
    displayName,
    email,
    emailVerifiedAt: user.email_confirmed_at ? new Date(user.email_confirmed_at) : null,
  };
}

export async function provisionSupabaseUser(user: SupabaseUser) {
  const identity = identityFromSupabase(user);
  const role = roleForVerifiedIdentity(identity.email, Boolean(identity.emailVerifiedAt));

  return prisma.$transaction(async (transaction) => {
    const existingByIdentity = await transaction.user.findUnique({
      where: { supabaseAuthUserId: identity.authUserId },
    });
    if (existingByIdentity) {
      return transaction.user.update({
        where: { id: existingByIdentity.id },
        data: {
          displayName: identity.displayName,
          email: identity.email,
          emailVerifiedAt: identity.emailVerifiedAt,
          role,
        },
      });
    }

    const existingEmail = await transaction.user.findUnique({ where: { email: identity.email } });
    if (existingEmail) {
      if (!identity.emailVerifiedAt) throw new Error("Verify this email before linking the account.");
      if (existingEmail.supabaseAuthUserId !== identity.authUserId) {
        throw new Error("Supabase must link this sign-in method to the existing authenticated identity.");
      }
      return transaction.user.update({
        where: { id: existingEmail.id },
        data: {
          displayName: identity.displayName,
          emailVerifiedAt: identity.emailVerifiedAt,
          role,
        },
      });
    }

    return transaction.user.create({
      data: {
        displayName: identity.displayName,
        email: identity.email,
        emailVerifiedAt: identity.emailVerifiedAt,
        role,
        supabaseAuthUserId: identity.authUserId,
      },
    });
  });
}

async function resolveAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const user = await provisionSupabaseUser(data.user);
  if (!user.emailVerifiedAt) return null;
  return {
    id: user.id,
    authUserId: user.supabaseAuthUserId,
    displayName: user.displayName,
    email: user.email,
    emailVerifiedAt: user.emailVerifiedAt,
    role: user.role,
    status: user.status,
  };
}

export const readAuthenticatedUser = cache(resolveAuthenticatedUser);

export async function requireUser() {
  const user = await readAuthenticatedUser();
  if (!user) redirect("/login");
  if (user.status !== "ACTIVE") redirect("/account-suspended");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/app");
  return user;
}

export async function requireUserForApi() {
  const user = await readAuthenticatedUser();
  return user?.status === "ACTIVE" ? user : null;
}

export async function requireAdminForApi() {
  const user = await requireUserForApi();
  return user?.role === "ADMIN" ? user : null;
}
