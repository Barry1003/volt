import "dotenv/config";
import { defineConfig } from "prisma/config";

/**
 * `npm run db:migrate` (and every Vercel build, see scripts/migrate-on-deploy.mjs) applies prisma/migrations.
 * Neon's direct URL is used when set (DATABASE_URL_UNPOOLED, which Neon's Vercel integration adds), else DATABASE_URL.
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL_UNPOOLED || process.env.DIRECT_URL || process.env.DATABASE_URL || "" },
});
