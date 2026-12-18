import { SettingsBack } from "@/components/console/SettingsNav";
import { ContactForm } from "@/components/console/SettingsForms";
import { contactDraft } from "@/lib/store";
import { staffState } from "@/lib/staff";
import { getStoreInfo } from "@/lib/store-server";

export default async function ContactSettings() {
  if ((await staffState()).state !== "staff") return null;
  const { contact } = await getStoreInfo();
  return (
    <>
      <SettingsBack />
      <ContactForm initial={contactDraft(contact)} />
    </>
  );
}
