import { getDb } from "@/db";
import { SettingsBack } from "@/components/console/SettingsNav";
import { AccessPanel, type TeamMember } from "@/components/console/SettingsForms";
import { staffState } from "@/lib/staff";
import { localPhone } from "@/lib/validate";

export default async function AccessSettings() {
  const me = await staffState();
  if (me.state !== "staff") return null;
  const db = await getDb();
  const staff = await db.user.findMany({ where: { role: "staff" }, select: { id: true, name: true, phoneNumber: true, email: true }, orderBy: { createdAt: "asc" } });
  const team: TeamMember[] = staff.map((u) => ({
    id: u.id,
    name: u.name,
    phone: u.phoneNumber ? localPhone(u.phoneNumber) : u.email.endsWith(".invalid") ? "" : u.email,
    you: u.id === me.user.id,
  }));
  return (
    <>
      <SettingsBack />
      <AccessPanel team={team} />
    </>
  );
}
