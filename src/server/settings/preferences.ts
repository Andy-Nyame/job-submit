import "server-only";

import { prisma } from "@/server/db/prisma";

export async function getPreferences(userId: string) {
  return prisma.userPreference.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });
}
