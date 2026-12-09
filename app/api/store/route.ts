import { connection } from "next/server";
import { getStoreInfo } from "@/lib/store-server";
import { json } from "@/lib/session-server";

/** Delivery fees and contact details, for the cart, checkout, footer and help links. */
export async function GET() {
  await connection();
  return json(await getStoreInfo());
}
