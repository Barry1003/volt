import { SettingsBack } from "@/components/console/SettingsNav";
import { StoreForm } from "@/components/console/SettingsForms";
import { staffState } from "@/lib/staff";
import { getStoreInfo } from "@/lib/store-server";

export default async function StoreSettings() {
  if ((await staffState()).state !== "staff") return null;
  const s = await getStoreInfo();
  return (
    <>
      <SettingsBack />
      <StoreForm initial={{ address: s.contact.address ?? "", hours: s.hours, pickup: s.pickup }} />
    </>
  );
}
