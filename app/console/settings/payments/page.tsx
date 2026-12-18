import { SettingsBack } from "@/components/console/SettingsNav";
import { PaymentsForm } from "@/components/console/SettingsForms";
import { paystackEnabled } from "@/lib/paystack";
import { staffState } from "@/lib/staff";
import { getStoreInfo } from "@/lib/store-server";

export default async function PaymentSettings() {
  if ((await staffState()).state !== "staff") return null;
  const s = await getStoreInfo();
  return (
    <>
      <SettingsBack />
      <PaymentsForm initial={s.payments} paystack={paystackEnabled} />
    </>
  );
}
