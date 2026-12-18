import { SettingsBack } from "@/components/console/SettingsNav";
import { ProductsForm } from "@/components/console/SettingsForms";
import { staffState } from "@/lib/staff";
import { getStoreInfo } from "@/lib/store-server";

export default async function ProductSettings() {
  if ((await staffState()).state !== "staff") return null;
  const s = await getStoreInfo();
  return (
    <>
      <SettingsBack />
      <ProductsForm warranty={s.warranty} lowStock={s.lowStock} />
    </>
  );
}
