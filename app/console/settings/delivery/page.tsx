import { SettingsBack } from "@/components/console/SettingsNav";
import { DeliveryForm } from "@/components/console/SettingsForms";
import { staffState } from "@/lib/staff";
import { getStoreInfo } from "@/lib/store-server";

export default async function DeliverySettings() {
  if ((await staffState()).state !== "staff") return null;
  const s = await getStoreInfo();
  return (
    <>
      <SettingsBack />
      <DeliveryForm fees={s.fees} times={s.delivery} />
    </>
  );
}
