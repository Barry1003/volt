import "server-only";
import { readdir, readFile } from "node:fs/promises";
import { PrismaClient } from "./generated/client";

/**
 * The database, through Prisma.
 * - DATABASE_URL set: Prisma over Neon's serverless driver on Vercel, or PostgreSQL over TCP locally.
 * - Not set, outside Vercel (local dev, CI): an in-memory Postgres (PGlite) with prisma/migrations applied,
 *   so the app and its tests run without an account. Sample orders, repairs and stock are added (SEED_SAMPLE=0 to skip).
 *   Data is gone when the server stops.
 * - Not set on Vercel: accounts are off (see accountsEnabled) and nothing here is called.
 */
export type DB = PrismaClient;
export type { Prisma } from "./generated/client";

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
    // On Vercel (edge/serverless), Neon's WebSocket adapter is required.
    // In local dev, the standard Prisma driver over TCP is more reliable.
    if (process.env.VERCEL) {
      const { PrismaNeon } = await import("@prisma/adapter-neon");
      return new PrismaClient({ adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL }) });
    }
    const { PrismaPg } = await import("@prisma/adapter-pg");
    return new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { PrismaPGlite } = await import("pglite-prisma-adapter");
  const pg = new PGlite();
  const dir = `${process.cwd()}/prisma/migrations`;
  const migDirs = (await readdir(dir, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  for (const name of migDirs) {
    const sql = await readFile(`${dir}/${name}/migration.sql`, "utf8");
    await pg.exec(sql);
  }
  const db = new PrismaClient({ adapter: new PrismaPGlite(pg) });
  if (process.env.SEED_SAMPLE !== "0") {
    const { seedSample } = await import("./seed");
    await seedSample(db);
  }
  return db;
}
