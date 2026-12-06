"use server";

import { redirect } from "next/navigation";

import { getAuthenticationConfiguration } from "@/config/env";
import { accessKeysMatch } from "@/domain/session-token";
import { createOwnerSession } from "@/server/auth/session";

export async function loginAction(formData: FormData) {
  const supplied = formData.get("accessKey");
  if (typeof supplied !== "string") redirect("/login?error=invalid");

  let configuration;
  try {
    configuration = getAuthenticationConfiguration();
  } catch {
    redirect("/login?error=configuration");
  }
  if (!accessKeysMatch(supplied, configuration.accessKey)) {
    redirect("/login?error=invalid");
  }

  await createOwnerSession();
  redirect("/app");
}
