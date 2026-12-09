import { connection } from "next/server";
import { getFees } from "@/lib/fees-server";
import { json } from "@/lib/session-server";

/** What delivery costs right now, for the cart and checkout. */
export async function GET() {
  await connection();
  return json(await getFees());
}
