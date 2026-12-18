import { SettingsBack } from "@/components/console/SettingsNav";
import { RepairsForm } from "@/components/console/SettingsForms";
import { staffState } from "@/lib/staff";
import { getStoreInfo } from "@/lib/store-server";

export default async function RepairSettings() {
  if ((await staffState()).state !== "staff") return null;
  const s = await getStoreInfo();
  return (
    <>
      <SettingsBack />
      <RepairsForm initial={s.repairs} />
    </>
  );
}
