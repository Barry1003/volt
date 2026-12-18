import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { ConsoleShell, type ConsoleTheme } from "@/components/console/ConsoleShell";
import { Icon } from "@/components/icons";
import { complaintCounts, orderCounts, repairCounts, unitCounts } from "@/lib/console-data";
import { staffState } from "@/lib/staff";

export const metadata: Metadata = { title: "Console · volt.", robots: { index: false } };

export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const who = await staffState();
  if (who.state !== "staff") return <Locked state={who.state} name={who.state === "not-staff" ? who.name : undefined} />;

  const [orders, repairs, units, complaints] = await Promise.all([orderCounts(), repairCounts(), unitCounts(), complaintCounts()]);
  const counts = { orders: orders.placed, repairs: repairs.booked, lab: units.in_lab, complaints: complaints.unread };

  const jar = await cookies();
  const t = jar.get("console-theme")?.value;
  const theme: ConsoleTheme = t === "light" || t === "system" ? t : "dark";

  return (
    <ConsoleShell counts={counts} user={{ name: who.user.name, phone: who.user.phone }} theme={theme} collapsed={jar.get("console-sidebar")?.value === "folded"}>
      {children}
    </ConsoleShell>
  );
}

function Locked({ state, name }: { state: "off" | "signed-out" | "not-staff"; name?: string }) {
  const [title, body] =
    state === "off"
      ? ["The console isn't switched on yet", "It needs the shop's database. Once accounts are on, staff sign in here with their phone."]
      : state === "signed-out"
        ? ["Sign in to open the console", "Use the phone number or Google account that was added as staff."]
        : [`${name ? `${name.split(" ")[0]}, this` : "This"} account isn’t staff`, "Ask someone on the team to add your number or email in Settings, then reload this page."];
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-[16px] border border-line">
        <Icon name="lock" size={22} />
      </span>
      <h1 className="font-display text-2xl font-bold tracking-[-0.02em]">{title}</h1>
      <p className="max-w-sm text-[15px] font-medium text-ink-2">{body}</p>
      <div className="mt-2 flex gap-3">
        {state === "signed-out" && (
          <Link href="/sign-in?next=/console" className="btn btn-primary px-6 py-3.5 text-sm">
            Sign in
          </Link>
        )}
        <Link href="/" className="btn btn-outline px-6 py-3.5 text-sm">
          Back to the shop
        </Link>
      </div>
    </main>
  );
}
