import { accountsEnabled } from "@/db";
import { getAuth } from "@/lib/auth-server";

const off = () => Response.json({ message: "Accounts aren't switched on yet." }, { status: 503 });

export async function GET(req: Request) {
  if (!accountsEnabled) return off();
  return (await getAuth()).handler(req);
}

export async function POST(req: Request) {
  if (!accountsEnabled) return off();
  return (await getAuth()).handler(req);
}
