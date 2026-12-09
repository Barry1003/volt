import { getDb } from "@/db";
import { PageHead } from "@/components/console/PageHead";
import { AddStaffForm, FeesForm, TeamRow, type TeamMember } from "@/components/console/SettingsForms";
import { getFees } from "@/lib/fees-server";
import { staffState } from "@/lib/staff";
import { localPhone } from "@/lib/validate";

export default async function ConsoleSettings() {
  const me = await staffState();
  if (me.state !== "staff") return null;
  const db = await getDb();
  const [fees, staff] = await Promise.all([
    getFees(),
    db.user.findMany({ where: { role: "staff" }, select: { id: true, name: true, phoneNumber: true }, orderBy: { createdAt: "asc" } }),
  ]);
  const team: TeamMember[] = staff
    .map((u) => ({ id: u.id, name: u.name, phone: u.phoneNumber ? localPhone(u.phoneNumber) : "", you: u.id === me.user.id }))
    .sort((a, b) => Number(b.you) - Number(a.you));

  return (
    <>
      <PageHead title="Settings" sub="Delivery fees and who can open the console" />
      <main className="flex max-w-3xl flex-col gap-6 px-4 py-4 lg:px-8">
        <section aria-labelledby="fees-h" className="card flex flex-col gap-4 px-4 py-4 lg:px-5 lg:py-5">
          <div className="flex flex-col gap-0.5">
            <h2 id="fees-h" className="text-[17px] font-bold">
              Delivery fees
            </h2>
            <p className="text-[13px] text-muted">Pickup from the store is always free. Orders already placed keep the fee they were charged.</p>
          </div>
          <FeesForm fees={fees} />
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
