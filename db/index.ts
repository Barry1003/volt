import "server-only";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

/**
 * The database.
 * - DATABASE_URL set (Neon): a pooled serverless connection.
 * - Not set, outside Vercel (local dev, CI): an in-memory Postgres (PGlite) with the migrations applied,
 *   so the app and its tests run without an account. Sample orders and repairs are added (SEED_SAMPLE=0 to skip).
 *   Data is gone when the server stops.
 * - Not set on Vercel: accounts are off (see accountsEnabled) and nothing here is called.
 */
export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;

export const accountsEnabled = !!process.env.DATABASE_URL || !process.env.VERCEL;

// Kept on globalThis: Next loads this module separately for pages and for API routes, and with the
// in-memory database each copy would otherwise get a database of its own.
const shared = globalThis as typeof globalThis & { __voltDb?: Promise<DB> };

export function getDb(): Promise<DB> {
  if (!accountsEnabled) throw new Error("Accounts are off: set DATABASE_URL.");
  shared.__voltDb ??= connect();
  return shared.__voltDb;
}

async function connect(): Promise<DB> {
  if (process.env.DATABASE_URL) {
    const { Pool } = await import("@neondatabase/serverless");
    const { drizzle } = await import("drizzle-orm/neon-serverless");
    return drizzle({ client: new Pool({ connectionString: process.env.DATABASE_URL }), schema }) as unknown as DB;
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const db = drizzle({ client: new PGlite(), schema });
  await migrate(db, { migrationsFolder: `${process.cwd()}/drizzle` });
  if (process.env.SEED_SAMPLE !== "0") {
    const { seedSample } = await import("./seed");
    await seedSample(db as unknown as DB);
  }
  return db as unknown as DB;
}
