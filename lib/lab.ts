import type { Kind } from "./data";

/**
 * The lab check every device passes before it is listed: 40 points for a phone, 40 for a laptop.
 * Ids are stable (they are stored with each unit), labels can be reworded freely.
 */
export type LabSection = { title: string; items: { id: string; label: string }[] };

const s = (title: string, items: [string, string][]): LabSection => ({ title, items: items.map(([id, label]) => ({ id, label })) });

const PHONE: LabSection[] = [
  s("Identity and locks", [
    ["imei-match", "IMEI in settings matches the label"],
    ["blacklist", "IMEI is not reported lost or stolen"],
    ["account-off", "Apple ID or Google account removed"],
    ["unlocked", "Works with an MTN and an Airtel SIM"],
    ["no-mdm", "No company management profile"],
  ]),
  s("Screen", [
    ["glass", "No cracks or chips"],
    ["pixels", "No dead or stuck pixels"],
    ["touch", "Touch works edge to edge"],
    ["burn-in", "No burn-in or tint"],
    ["brightness", "Full brightness range and auto-brightness"],
    ["genuine-screen", "Original screen (parts check)"],
  ]),
  s("Body", [
    ["frame", "Frame marks match the grade"],
    ["back", "Back glass intact"],
    ["buttons", "Power, volume and mute buttons click"],
    ["sim-tray", "SIM tray present and seats flush"],
  ]),
  s("Battery and charging", [
    ["battery-health", "Battery health read and recorded"],
    ["cycles", "Charge cycles read"],
    ["cable-charge", "Charges by cable"],
    ["wireless", "Wireless charging, if the model has it"],
    ["drain", "Holds charge through a 1-hour test"],
  ]),
  s("Cameras", [
    ["cam-main", "Main camera sharp, no dust in the lens"],
    ["cam-other", "Ultra-wide and zoom cameras"],
    ["cam-front", "Front camera"],
    ["focus-flash", "Autofocus and flash"],
    ["video", "Records video with stabilisation"],
  ]),
  s("Face ID, fingerprint and sensors", [
    ["biometrics", "Face ID or fingerprint enrols and unlocks"],
    ["proximity", "Proximity sensor blanks the screen on calls"],
    ["motion", "Gyroscope and compass"],
    ["haptics", "Vibration motor"],
    ["light-sensor", "Ambient light sensor"],
  ]),
  s("Sound", [
    ["earpiece", "Earpiece"],
    ["speakers", "Loudspeakers at full volume, no rattle"],
    ["mics", "All microphones"],
    ["bt-audio", "Bluetooth headphones"],
  ]),
  s("Calls and connections", [
    ["calls", "Makes and receives a call"],
    ["data", "Mobile data on 4G"],
    ["wifi", "Wi-Fi"],
    ["bt-gps", "Bluetooth, NFC and GPS"],
  ]),
  s("Software", [
    ["reset", "Factory reset, no old data"],
    ["updated", "Latest software installed"],
  ]),
];

const LAPTOP: LabSection[] = [
  s("Identity and locks", [
    ["serial-match", "Serial in settings matches the label"],
    ["stolen", "Serial is not reported lost or stolen"],
    ["account-off", "Find My or activation lock off"],
    ["firmware-pw", "No firmware or BIOS password"],
    ["no-mdm", "No company management profile"],
  ]),
  s("Screen and hinge", [
    ["glass", "No cracks or pressure marks"],
    ["pixels", "No dead or stuck pixels"],
    ["backlight", "Even backlight, no bleed"],
    ["hinge", "Hinge holds the screen at any angle"],
    ["touch", "Touch and pen, if the model has them"],
  ]),
  s("Keyboard and trackpad", [
    ["keys", "Every key types"],
    ["key-light", "Keyboard backlight"],
    ["trackpad", "Trackpad click and gestures"],
    ["biometrics", "Touch ID or fingerprint reader"],
    ["fn-keys", "Function and media keys"],
  ]),
  s("Body", [
    ["lid", "Lid marks match the grade"],
    ["base", "Base and palm rest marks match the grade"],
    ["feet", "Rubber feet present"],
    ["screws", "All screws present, not stripped"],
  ]),
  s("Battery and power", [
    ["battery-health", "Battery health read and recorded"],
    ["cycles", "Charge cycles read"],
    ["charges", "Charges with the supplied charger"],
    ["drain", "Holds charge through a 1-hour test"],
    ["charger", "Charger and cable are genuine"],
  ]),
  s("Ports", [
    ["usb-c", "Every USB-C or Thunderbolt port"],
    ["usb-a", "USB-A ports, if fitted"],
    ["display-out", "HDMI or external display"],
    ["card-reader", "SD card reader, if fitted"],
    ["audio-jack", "Headphone jack"],
  ]),
  s("Performance", [
    ["ssd", "SSD health check passes"],
    ["ram", "Memory test passes"],
    ["stress", "10-minute stress test, no shutdown"],
    ["fans", "Fans and temperatures normal"],
  ]),
  s("Sound, camera and wireless", [
    ["speakers", "Speakers at full volume, no rattle"],
    ["mics", "Microphones"],
    ["webcam", "Webcam"],
    ["wifi-bt", "Wi-Fi and Bluetooth"],
  ]),
  s("Software", [
    ["clean-install", "Clean install of the operating system"],
    ["updated", "Latest updates and drivers"],
    ["activation", "Windows or macOS activated"],
  ]),
];

export const labSections = (kind: Kind) => (kind === "phone" ? PHONE : LAPTOP);
export const labItemIds = (kind: Kind) => labSections(kind).flatMap((sec) => sec.items.map((i) => i.id));

/** Checks that are done, out of all of them, for a stored checklist. Unknown ids are ignored. */
export function labProgress(kind: Kind, checks: Record<string, boolean> | null | undefined) {
  const ids = labItemIds(kind);
  const done = ids.filter((id) => checks?.[id]).length;
  return { done, total: ids.length, complete: done === ids.length };
}
