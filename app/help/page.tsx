import type { Metadata } from "next";
import { accountsEnabled } from "@/db";
import { HelpForm } from "./HelpForm";

export const metadata: Metadata = { title: "Get help · volt.", description: "Tell volt. what went wrong with an order, a delivery or a repair." };

export default async function HelpPage({ searchParams }: { searchParams: Promise<{ ref?: string; topic?: string }> }) {
  const sp = await searchParams;
  const ref = typeof sp.ref === "string" ? sp.ref.toUpperCase().slice(0, 20) : "";
  const topic = typeof sp.topic === "string" ? sp.topic : ref.startsWith("REP-") ? "repair" : ref ? "order" : "";
  return <HelpForm refId={ref} topic={topic} formOn={accountsEnabled} />;
}
