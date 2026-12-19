import Link from "next/link";
import { SETTINGS_SECTIONS } from "@/components/console/settings-sections";
import { Icon } from "@/components/icons";
import { naira } from "@/lib/data";
import { hourLabel, hoursLabel, warrantyText } from "@/lib/shop-settings";
import { staffState } from "@/lib/staff";
import { getStoreInfo } from "@/lib/store-server";
import { whatsappEnabled } from "@/lib/whatsapp";
import { shopProducts } from "@/lib/catalogue";
import { getHeroSlides } from "@/lib/hero-server";

/** Settings home: every section with what it's set to now. On phones this is the way in to each one. */
export default async function SettingsHome() {
  if ((await staffState()).state !== "staff") return null;
  const s = await getStoreInfo();
  const hero = await getHeroSlides(await shopProducts());
  const pay = [s.payments.card && "Card", s.payments.transfer && "Transfer", s.payments.cod && "Pay on delivery"].filter(Boolean).join(", ");
  const now: Record<string, string> = {
    homepage: `${hero.length} featured ${hero.length === 1 ? "device" : "devices"}`,
    "shop-showcase": `${s.shopHeroSlugs.length} featured ${s.shopHeroSlugs.length === 1 ? "product" : "products"}`,
    store: `${capital(hoursLabel(s.hours))}${s.pickup ? "" : ". No pickup"}`,
    contact: s.contact.whatsapp ? "WhatsApp is set" : "No WhatsApp number yet",
    whatsapp: whatsappEnabled ? "Connected" : "Not connected yet",
    delivery: `Standard ${naira(s.fees.standard)}, order by ${hourLabel(s.delivery.cutoff)}${s.delivery.express ? `. Express ${naira(s.fees.express)}` : ". No express"}`,
    payments: pay,
    repairs: `${s.repairs.filter((r) => !r.hidden).length} repairs on the list`,
    products: `${warrantyText(s.warranty.newMonths)} new, ${warrantyText(s.warranty.usedMonths).replace(" warranty", "")} used`,
  };
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {SETTINGS_SECTIONS.map((x) => (
        <li key={x.slug}>
          <Link href={`/console/settings/${x.slug}`} className="card flex h-full items-start gap-3.5 p-4 transition-colors hover:bg-ground">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-surface text-muted">
              <Icon name={x.icon} size={17} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm font-semibold">{x.label}</span>
              <span className="text-[13px] text-muted">{x.sub}</span>
              {now[x.slug] && <span className="mt-1 truncate text-[13px] font-medium text-ink-2">{now[x.slug]}</span>}
            </span>
            <Icon name="right" size={16} className="mt-2.5 text-faint" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
