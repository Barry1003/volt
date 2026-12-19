import { getDb } from "@/db";
import { PageHead } from "@/components/console/PageHead";
import { AddStaffForm, ContactForm, FeesForm, TeamRow, type TeamMember } from "@/components/console/SettingsForms";
import { getStoreInfo } from "@/lib/store-server";
import { contactDraft } from "@/lib/store";
import { staffState } from "@/lib/staff";
import { localPhone } from "@/lib/validate";
import { getCatalogue } from "@/lib/catalogue";
import { ShopHeroForm } from "@/components/console/ShopHeroForm";
import { shopHeroSlides } from "@/lib/shop-hero";

export default async function ConsoleSettings() {
  const me = await staffState();
  if (me.state !== "staff") return null;
  const db = await getDb();
  const [{ fees, contact, shopHeroSlugs }, staff, catalogue] = await Promise.all([
    getStoreInfo(),
    db.user.findMany({ where: { role: "staff" }, select: { id: true, name: true, phoneNumber: true, email: true }, orderBy: { createdAt: "asc" } }),
    getCatalogue(),
  ]);
  const team: TeamMember[] = staff
    .map((u) => ({ id: u.id, name: u.name, phone: u.phoneNumber ? localPhone(u.phoneNumber) : u.email.endsWith(".invalid") ? "" : u.email, you: u.id === me.user.id }))
    .sort((a, b) => Number(b.you) - Number(a.you));

  return (
    <>
      <PageHead title="Settings" sub="Shop highlights, delivery, contact details and team access" />
      <main className="flex max-w-3xl flex-col gap-6 px-4 py-4 lg:px-8">
        <section aria-labelledby="shop-hero-h" className="card flex flex-col gap-4 px-4 py-4 lg:px-5 lg:py-5">
          <div className="flex flex-col gap-0.5">
            <h2 id="shop-hero-h" className="text-[17px] font-bold">Shop featured items</h2>
            <p className="text-[13px] text-muted">Choose and order the products in the rotating showcase at the top of the shop. Product photos, prices and features come from each product’s editor.</p>
          </div>
          <ShopHeroForm initial={shopHeroSlugs} products={catalogue.filter((p) => p.published).map((p) => ({ slug: p.slug, name: p.name, brand: p.brand, image: shopHeroSlides([p], [p.slug])[0].image, kind: p.kind }))} />
        </section>
        <section aria-labelledby="fees-h" className="card flex flex-col gap-4 px-4 py-4 lg:px-5 lg:py-5">
          <div className="flex flex-col gap-0.5">
            <h2 id="fees-h" className="text-[17px] font-bold">
              Delivery fees
            </h2>
            <p className="text-[13px] text-muted">Pickup from the store is always free. Orders already placed keep the fee they were charged.</p>
          </div>
          <FeesForm fees={fees} />
        </section>

        <section aria-labelledby="contact-h" className="card flex flex-col gap-4 px-4 py-4 lg:px-5 lg:py-5">
          <div className="flex flex-col gap-0.5">
            <h2 id="contact-h" className="text-[17px] font-bold">
              Contact and socials
            </h2>
            <p className="text-[13px] text-muted">Shown in the shop’s footer. Complaints open a WhatsApp chat with the number here.</p>
          </div>
          <ContactForm draft={contactDraft(contact)} />
        </section>

        <section aria-labelledby="team-h" className="card flex flex-col">
          <div className="flex flex-col gap-0.5 px-4 pt-4 lg:px-5 lg:pt-5">
            <h2 id="team-h" className="text-[17px] font-bold">
              Team
            </h2>
            <p className="text-[13px] text-muted">Everyone here can open the console, move orders and repairs, and change these settings.</p>
          </div>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {team.map((m) => (
              <TeamRow key={m.id} m={m} />
            ))}
          </ul>
          <div className="px-4 py-4 lg:px-5">
            <AddStaffForm />
          </div>
        </section>
      </main>
    </>
  );
}
