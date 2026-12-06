import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getAuthenticationConfiguration } from "@/config/env";
import { createOwnerSessionToken, readOwnerSessionToken } from "@/domain/session-token";
import { prisma } from "@/server/db/prisma";

const SESSION_COOKIE = "myexamprep_session";
const ownerSelection = { displayName: true, id: true, ownerKey: true } as const;

async function findOrCreateOwner(ownerKey: string) {
  const existingOwner = await prisma.user.findUnique({
    where: { ownerKey },
    select: ownerSelection,
  });
  if (existingOwner) return existingOwner;

  try {
    return await prisma.user.create({
      data: { ownerKey },
      select: ownerSelection,
    });
  } catch (error) {
    // Parallel first requests can race to provision the one local owner. If the
    // other request won, use that row; otherwise preserve the original failure.
    const concurrentlyCreatedOwner = await prisma.user.findUnique({
      where: { ownerKey },
      select: ownerSelection,
    });
    if (concurrentlyCreatedOwner) return concurrentlyCreatedOwner;
    throw error;
  }
}

export async function readOwnerSession() {
  try {
    const configuration = getAuthenticationConfiguration();
    const cookieStore = await cookies();
    const session = readOwnerSessionToken(
      cookieStore.get(SESSION_COOKIE)?.value,
      configuration.sessionSecret,
    );
    return session?.ownerKey === configuration.ownerKey ? session : null;
  } catch {
    return null;
  }
}

export async function createOwnerSession() {
  const configuration = getAuthenticationConfiguration();
  const token = createOwnerSessionToken(
    configuration.ownerKey,
    configuration.sessionSecret,
  );
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearOwnerSession() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    maxAge: 0,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}

export async function requireOwner() {
  const session = await readOwnerSession();
  if (!session) redirect("/login");

  return findOrCreateOwner(session.ownerKey);
}

export async function requireOwnerForApi() {
  const session = await readOwnerSession();
  if (!session) return null;
  return findOrCreateOwner(session.ownerKey);
}
