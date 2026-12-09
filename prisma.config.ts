import "dotenv/config";
import { defineConfig } from "prisma/config";

/** `npm run db:migrate` applies prisma/migrations to DATABASE_URL (Neon: use the direct, unpooled URL). */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
