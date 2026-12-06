import { config } from "dotenv";
import { defineConfig } from "prisma/config";

import { databaseUrlForMyExamPrep } from "./src/config/database-url";

config({ path: [".env.local", ".env"], quiet: true });

const sourceUrl = process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  ...(sourceUrl
    ? { datasource: { url: databaseUrlForMyExamPrep(sourceUrl) } }
    : {}),
});
