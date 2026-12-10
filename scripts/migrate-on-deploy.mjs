// Runs before `next build`. On Vercel with a database connected, applies any new prisma/migrations, so a deploy
// never serves pages that read tables the database doesn't have yet. Elsewhere it does nothing.
// A failed migration fails the build, and Vercel keeps the last good deploy live.
import { spawnSync } from "node:child_process";

if (!process.env.VERCEL || !process.env.DATABASE_URL || process.env.SKIP_DB_MIGRATE === "1") process.exit(0);

console.log("[migrate] Applying database migrations (prisma migrate deploy)…");
const r = spawnSync("npx", ["prisma", "migrate", "deploy"], { stdio: "inherit", shell: process.platform === "win32" });
process.exit(r.status ?? 1);
