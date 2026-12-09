// Promote (or demote) a signed-up account to volt staff on the Neon database.
// Usage: DATABASE_URL=... npm run staff -- 0803 412 5590        (add)
//        DATABASE_URL=... npm run staff -- --remove 0803 412 5590
import { neon } from "@neondatabase/serverless";

const args = process.argv.slice(2);
const remove = args[0] === "--remove";
const digits = args.slice(remove ? 1 : 0).join("").replace(/\D/g, "");
if (!process.env.DATABASE_URL || digits.length < 10) {
  console.error("Usage: DATABASE_URL=... npm run staff -- [--remove] 0803 412 5590");
  process.exit(1);
}
const phone = digits.startsWith("234") ? `+${digits}` : `+234${digits.replace(/^0/, "")}`;
const sql = neon(process.env.DATABASE_URL);
const rows = await sql`update "user" set role = ${remove ? "customer" : "staff"}, updated_at = now() where phone_number = ${phone} returning name`;
if (!rows.length) {
  console.error(`No account uses ${phone} yet. Sign in with it once, then run this again.`);
  process.exit(1);
}
console.log(`${rows[0].name || phone} is now ${remove ? "a customer" : "staff"}.`);
