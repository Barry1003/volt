import { SettingsBack } from "@/components/console/SettingsNav";
import { AppearancePanel } from "@/components/console/SettingsForms";
import { staffState } from "@/lib/staff";

export default async function AppearanceSettings() {
  if ((await staffState()).state !== "staff") return null;
  return (
    <>
      <SettingsBack />
      <AppearancePanel />
    </>
  );
}
