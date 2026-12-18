import { PageHead } from "@/components/console/PageHead";
import { SettingsNav } from "@/components/console/SettingsNav";
import { staffState } from "@/lib/staff";

/** Settings: the section list on the left (desktop), the open section on the right. */
export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  if ((await staffState()).state !== "staff") return null;
  return (
    <>
      <PageHead title="Settings" sub="How your shop runs: hours, delivery, payments, prices and access" />
      <div className="flex gap-8 px-4 py-5 lg:px-8 lg:py-6">
        <SettingsNav />
        <main className="flex min-w-0 max-w-4xl flex-1 flex-col gap-5">{children}</main>
      </div>
    </>
  );
}
