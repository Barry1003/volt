import { defineConfig } from "drizzle-kit";

/** `npm run db:generate` writes SQL migrations to drizzle/; `npm run db:migrate` applies them to DATABASE_URL (Neon). */
export default defineConfig({
  schema: "./db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
