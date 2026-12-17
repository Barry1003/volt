import Link from "next/link";
import { PageHead } from "@/components/console/PageHead";
import { Icon, type IconName } from "@/components/icons";
import { staffState } from "@/lib/staff";

const LINKS: { href: string; label: string; sub: string; icon: IconName }[] = [
  { href: "/console/products", label: "Products", sub: "Stock per product, on or off sale", icon: "tag" },
  { href: "/console/customers", label: "Customers", sub: "Everyone who has signed up", icon: "user" },
  { href: "/console/promotions", label: "Promotions", sub: "Promo codes for the cart", icon: "star" },
  { href: "/console/settings", label: "Settings", sub: "Delivery fees, contacts and the team", icon: "sliders" },
];

/** On phones the bottom bar has room for four places; the rest are listed here. */
export default async function ConsoleMore() {
  if ((await staffState()).state !== "staff") return null;
  return (
    <>
      <PageHead title="More" />
      <main className="px-4 py-4 lg:px-8">
        <ul className="card divide-y divide-line">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="flex min-h-16 items-center gap-3.5 px-4 py-3">
                <Icon name={l.icon} size={20} />
                <span className="flex flex-1 flex-col">
                  <span className="text-[15px] font-bold">{l.label}</span>
                  <span className="text-[13px] text-muted">{l.sub}</span>
                </span>
                <Icon name="right" size={16} className="text-muted-2" />
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
