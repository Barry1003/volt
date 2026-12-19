"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Footer, HelpLink, MobileBar, MobileTabBar, SiteHeader } from "@/components/chrome";
import { Icon } from "@/components/icons";
import { signOut, useSession } from "@/lib/auth";
import { Order, useCart } from "@/lib/cart";
import { plural } from "@/lib/cart-math";
import { naira } from "@/lib/data";
import { shortDate } from "@/lib/dates";
import { useIsClient } from "@/lib/persisted";
import { RepairBooking, repairStore } from "@/lib/repairs";
import { localPhone } from "@/lib/validate";
import { useWishlist } from "@/lib/wishlist";

export default function AccountPage() {
  const ready = useIsClient();
  const { user, pending } = useSession();
  const { orders: localOrders } = useCart();
  const localRepairs = repairStore.use();
  const history = useHistory(user?.id);
  // This device's copies first (they open the receipt pages), then anything made on other devices.
  const orders = mergeById(localOrders, history.orders);
  const repairs = mergeById(localRepairs, history.repairs);
  const { slugs } = useWishlist();
  const router = useRouter();

  return (
    <>
      <SiteHeader />
      <MobileBar title="Account" />
      <main className="mx-auto flex w-full max-w-[880px] flex-1 flex-col gap-5 px-4 pb-12 pt-4 md:gap-6 md:px-8 md:pt-10">
        {!ready || pending ? (
          <div className="skeleton h-40 rounded-[16px]" />
        ) : !user ? (
          <section className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-[16px] border border-line">
              <Icon name="user" size={24} />
            </span>
            <h1 className="font-display text-2xl font-bold tracking-[-0.02em]">Sign in to see your account</h1>
            <p className="max-w-sm text-[15px] font-medium text-ink-2">Your orders, saved items and repair tickets, on every device.</p>
            <Link href="/sign-in?next=/account" className="btn btn-primary mt-2 px-6 py-3.5 text-sm">
              Sign in with email or phone
            </Link>
          </section>
        ) : (
          <>
            <section className="card flex flex-col gap-4 px-5 py-5 md:flex-row md:items-center md:justify-between md:px-7 md:py-6">
              <div className="flex items-center gap-4">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-ink font-display text-lg font-bold text-white">
                  {(user.name || "?").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
                </span>
                <div className="flex flex-col">
                  <h1 className="font-display text-[22px] font-bold tracking-[-0.02em] md:text-[28px]">{user.name || "Your account"}</h1>
                  <span className="num text-[15px] font-medium text-ink-2">{user.phone ? localPhone(user.phone) : user.email}</span>
                </div>
              </div>
              <div className="flex gap-2">
                {/* staff only: the way into the store console */}
                {user.role === "staff" && (
                  <Link href="/console" className="btn btn-primary flex-1 px-5 py-3 text-sm md:flex-none">
                    Open staff console
                  </Link>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    await signOut();
                    router.replace("/");
                  }}
                  className="btn btn-outline flex-1 px-5 py-3 text-sm md:flex-none"
                >
                  Sign out
                </button>
              </div>
            </section>

            <section className="card flex flex-col px-5 py-5 md:px-7 md:py-6">
              <h2 className="mb-3 font-display text-lg font-semibold tracking-[-0.02em] md:text-xl">Orders</h2>
              {orders.length === 0 ? (
                <Empty text="No orders yet." href="/shop" cta="Browse gadgets" />
              ) : (
                <ul className="flex flex-col">
                  {orders.map((o, k) => (
                    <li key={o.id} className={k ? "border-t border-line" : ""}>
                      <Link href={`/order/${o.id}`} className="flex items-center gap-3.5 py-3.5 transition-colors hover:text-ink-2">
                        <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[10px] bg-plate">
                          {o.items[0] && <Image src={o.items[0].image} alt="" fill sizes="48px" className="object-contain p-1" />}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-[15px] font-bold">
                            {o.items[0]?.name}
                            {o.items.length > 1 ? ` and ${plural(o.items.length - 1, "more item")}` : ""}
                          </span>
                          <span className="text-[13px] font-medium text-muted">
                            <span className="font-mono">{o.id}</span>
                            {o.placedAt ? ` · ${shortDate(new Date(o.placedAt))}` : ""}
                          </span>
                        </span>
                        <span className="num text-[15px] font-bold">{naira(o.total)}</span>
                        <Icon name="right" size={16} className="text-muted-2" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className="grid gap-5 md:grid-cols-2 md:gap-6">
              <section className="card flex flex-col px-5 py-5 md:px-7 md:py-6">
                <h2 className="mb-3 font-display text-lg font-semibold tracking-[-0.02em] md:text-xl">Repair tickets</h2>
                {repairs.length === 0 ? (
                  <Empty text="No repairs booked." href="/repairs" cta="Book a repair" />
                ) : (
                  <ul className="flex flex-col">
                    {repairs.map((r, k) => (
                      <li key={r.id} className={k ? "border-t border-line" : ""}>
                        <Link href={`/repairs/booked/${r.id}`} className="flex items-center gap-3 py-3.5">
                          <Icon name="wrench" size={18} />
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className="truncate text-[15px] font-bold">
                              {r.device} · {r.problem}
                            </span>
                            <span className="font-mono text-[13px] text-muted">{r.id}</span>
                          </span>
                          <Icon name="right" size={16} className="text-muted-2" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <section className="card flex flex-col px-5 py-5 md:px-7 md:py-6">
                <h2 className="mb-3 font-display text-lg font-semibold tracking-[-0.02em] md:text-xl">Saved</h2>
                <Link href="/?cat=saved" className="flex min-h-11 items-center gap-3">
                  <Icon name="heart" size={18} />
                  <span className="flex-1 text-[15px] font-bold">{plural(slugs.length, "saved product")}</span>
                  <Icon name="right" size={16} className="text-muted-2" />
                </Link>
                {slugs.length > 0 && <ShareWishlist slugs={slugs} />}
              </section>
              <HelpLink />
            </div>
          </>
        )}
      </main>
      <Footer />
      <MobileTabBar />
    </>
  );
}

type History = { orders: Order[]; repairs: RepairBooking[] };
const NO_HISTORY: History = { orders: [], repairs: [] };

/** Orders and repairs on the account, from any device. */
function useHistory(userId: string | undefined): History {
  const [h, setH] = useState<{ for: string; data: History } | null>(null);
  useEffect(() => {
    if (!userId) return;
    let live = true;
    fetch("/api/me/history")
      .then((r) => (r.ok ? r.json() : NO_HISTORY))
      .then((data: History) => live && setH({ for: userId, data }))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [userId]);
  return h && h.for === userId ? h.data : NO_HISTORY;
}

const mergeById = <T extends { id: string }>(a: T[], b: T[]) => [...a, ...b.filter((x) => !a.some((y) => y.id === x.id))];

function ShareWishlist({ slugs }: { slugs: string[] }) {
  const [shared, setShared] = useState(false);
  const share = async () => {
    const url = `${window.location.origin}/?cat=saved&list=${slugs.join(",")}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "My saved items on volt.", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShared(true);
      setTimeout(() => setShared(false), 2000);
    } catch { /* cancelled */ }
  };
  return (
    <button onClick={share} className="mt-2 flex items-center gap-2 text-[13px] font-bold text-accent">
      <Icon name="share" size={14} />
      {shared ? "Link copied!" : "Share your saved items"}
    </button>
  );
}

function Empty({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="text-[15px] font-medium text-ink-2">{text}</span>
      <Link href={href} className="btn btn-outline px-4 py-2.5 text-sm">
        {cta}
      </Link>
    </div>
  );
}
