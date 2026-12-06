"use server";

import { redirect } from "next/navigation";

import { clearOwnerSession } from "@/server/auth/session";

export async function logoutAction() {
  await clearOwnerSession();
  redirect("/login");
}
