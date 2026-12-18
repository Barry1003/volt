import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { accountsEnabled, getDb } from "@/db";
import { complaintFromToken } from "@/lib/complaints-server";
import { complaintSubject } from "@/lib/complaints";
import { lagosWhen } from "@/lib/lagos";
import { Thread } from "./Thread";

export const metadata: Metadata = { title: "Your message · volt.", robots: { index: false } };

/** The customer's own page for one complaint: what they sent, the owner's replies, and a box to add more. */
export default async function ComplaintPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ sent?: string }> }) {
  await connection();
  const token = decodeURIComponent((await params).token);
  const sent = (await searchParams).sent === "1";
  const id = accountsEnabled ? await complaintFromToken(token) : null;
  const c = id
    ? await (await getDb()).complaint.findUnique({ where: { id }, include: { messages: { orderBy: { at: "asc" }, select: { id: true, author: true, body: true, at: true } } } })
    : null;
  if (!c) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="font-display text-2xl font-bold">This link doesn’t work</h1>
        <p className="font-medium text-muted">Send us a new message and we’ll pick it up from there.</p>
        <Link href="/help" className="btn btn-primary mt-2 px-6 py-3.5 text-sm">
          Get help
        </Link>
      </main>
    );
  }
  return (
    <Thread
      token={token}
      sent={sent}
      complaint={{ id: c.id, subject: complaintSubject(c), status: c.status, first: c.name.split(" ")[0] ?? c.name }}
      messages={c.messages.map((m) => ({ id: m.id, mine: m.author === "customer", body: m.body, when: lagosWhen(m.at) }))}
    />
  );
}
