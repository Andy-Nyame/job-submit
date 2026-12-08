"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { prisma } from "@/server/db/prisma";
import { requireAdmin } from "@/server/auth/session";

const statusInput = z.object({
  status: z.enum(["ACTIVE", "SUSPENDED"]),
  userId: z.uuid(),
});

export async function updateUserStatusAction(formData: FormData) {
  const admin = await requireAdmin();
  const parsed = statusInput.safeParse({ status: formData.get("status"), userId: formData.get("userId") });
  if (!parsed.success || parsed.data.userId === admin.id) return;

  await prisma.$transaction([
    prisma.user.update({ where: { id: parsed.data.userId }, data: { status: parsed.data.status } }),
    prisma.adminAuditLog.create({
      data: {
        action: "admin.user.status_changed",
        actorUserId: admin.id,
        purpose: "Account safety and access administration",
        targetId: parsed.data.userId,
        targetType: "User",
        metadata: { status: parsed.data.status },
      },
    }),
  ]);
  revalidatePath("/admin");
}

export async function savePlatformSettingsAction(formData: FormData) {
  const admin = await requireAdmin();
  const concurrent = z.coerce.number().int().min(1).max(1).safeParse(formData.get("maxConcurrentGeneration"));
  if (!concurrent.success) return;
  await prisma.$transaction([
    prisma.platformSetting.upsert({
      where: { key: "maxConcurrentGeneration" },
      update: { updatedBy: admin.id, value: concurrent.data },
      create: { key: "maxConcurrentGeneration", updatedBy: admin.id, value: concurrent.data },
    }),
    prisma.adminAuditLog.create({
      data: {
        action: "admin.platform_setting.updated",
        actorUserId: admin.id,
        purpose: "Protect local AI resource capacity",
        targetId: "maxConcurrentGeneration",
        targetType: "PlatformSetting",
        metadata: { value: concurrent.data },
      },
    }),
  ]);
  revalidatePath("/admin");
}
