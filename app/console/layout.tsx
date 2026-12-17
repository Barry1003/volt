import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/chrome";
import { ConsoleNav } from "@/components/console/ConsoleNav";
import { KeyboardShortcuts } from "@/components/console/KeyboardShortcuts";
import { Icon } from "@/components/icons";
import { orderCounts, repairCounts, unitCounts } from "@/lib/console-data";
import { staffState } from "@/lib/staff";

export const metadata: Metadata = { title: "Console · volt.", robots: { index: false } };

export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const who = await staffState();
  if (who.state !== "staff") return <Locked state={who.state} name={who.state === "not-staff" ? who.name : undefined} />;

  const [orders, repairs, units] = await Promise.all([orderCounts(), repairCounts(), unitCounts()]);
  const counts = { orders: orders.placed, repairs: repairs.booked, lab: units.in_lab };

  return (
    <div className="flex min-h-screen flex-1 bg-ground">
      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[232px] shrink-0 flex-col border-r border-line bg-surface px-4 py-5 lg:flex">
        <div className="flex items-center gap-2 px-2">
          <Logo size="sm" />
          <span className="tag border border-line text-muted-2">Console</span>
        </div>
        <ConsoleNav counts={counts} variant="side" />
        <div className="mt-auto flex flex-col gap-1 border-t border-line px-2 pt-4">
          <span className="truncate text-[13px] font-bold">{who.user.name || "Staff"}</span>
          <Link href="/" className="flex min-h-11 items-center gap-1.5 text-[13px] font-semibold text-ink-2">
            <Icon name="left" size={14} strokeWidth={2} /> Back to the shop
          </Link>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">{children}</div>
      <ConsoleNav counts={counts} variant="bottom" />
      <KeyboardShortcuts />
    </div>
  );
}

function Locked({ state, name }: { state: "off" | "signed-out" | "not-staff"; name?: string }) {
  const [title, body] =
    state === "off"
      ? ["The console isn’t switched on yet", "It needs the shop’s database. Once accounts are on, staff sign in here with their phone."]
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
