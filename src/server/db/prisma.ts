import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

import {
  databaseUrlForMyExamPrep,
  myExamPrepDatabaseSchema,
} from "@/config/database-url";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  const source = process.env.DATABASE_URL;
  if (!source) throw new Error("DATABASE_URL is required.");
  const adapter = new PrismaPg(
    { connectionString: databaseUrlForMyExamPrep(source) },
    { schema: myExamPrepDatabaseSchema() },
  );
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
