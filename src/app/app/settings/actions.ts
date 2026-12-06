"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireOwner } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

function text(formData: FormData, name: string, maximum: number) {
  const value = formData.get(name);
  if (typeof value !== "string") throw new Error(`${name} is required.`);
  const normalized = value.trim().replace(/\s+/gu, " ");
  if (!normalized || normalized.length > maximum) throw new Error(`${name} is invalid.`);
  return normalized;
}

export async function updateSettingsAction(formData: FormData) {
  const owner = await requireOwner();
  try {
    const displayName = text(formData, "displayName", 120);
    const appearance = text(formData, "appearance", 10);
    const mode = text(formData, "defaultExaminationMode", 10);
    const endpoint = new URL(text(formData, "ollamaEndpoint", 500));
    const model = text(formData, "ollamaModel", 160);
    const minutes = Number(formData.get("defaultExaminationMinutes"));
    const timeoutMs = Number(formData.get("ollamaTimeoutMs"));
    if (!(["DARK", "LIGHT", "SYSTEM"] as string[]).includes(appearance)) throw new Error("Appearance is invalid.");
    if (!(["TIMED", "UNTIMED"] as string[]).includes(mode)) throw new Error("Default examination mode is invalid.");
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 600) throw new Error("Duration must be between 5 and 600 minutes.");
    if (!Number.isInteger(timeoutMs) || timeoutMs < 1_000 || timeoutMs > 120_000) throw new Error("Timeout must be between 1 and 120 seconds.");
    if (!(["http:", "https:"] as string[]).includes(endpoint.protocol)) throw new Error("Ollama endpoint must use HTTP or HTTPS.");

    await prisma.$transaction([
      prisma.user.update({ where: { id: owner.id }, data: { displayName } }),
      prisma.userPreference.upsert({
        where: { userId: owner.id },
        create: {
          appearance: appearance as "DARK" | "LIGHT" | "SYSTEM",
          defaultExaminationMinutes: minutes,
          defaultExaminationMode: mode as "TIMED" | "UNTIMED",
          ollamaEndpoint: endpoint.toString().replace(/\/$/u, ""),
          ollamaModel: model,
          ollamaTimeoutMs: timeoutMs,
          userId: owner.id,
        },
        update: {
          appearance: appearance as "DARK" | "LIGHT" | "SYSTEM",
          defaultExaminationMinutes: minutes,
          defaultExaminationMode: mode as "TIMED" | "UNTIMED",
          ollamaEndpoint: endpoint.toString().replace(/\/$/u, ""),
          ollamaModel: model,
          ollamaTimeoutMs: timeoutMs,
        },
      }),
    ]);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Settings could not be saved.";
    redirect(`/app/settings?error=${encodeURIComponent(message)}`);
  }
  revalidatePath("/app", "layout");
  redirect("/app/settings?saved=1");
}
