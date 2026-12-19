export type ComponentConfig = {
  name: string;
  geometry: "box" | "cylinder" | "rounded";
  size: [number, number, number];
  offset: [number, number, number];
  explodedOffset: [number, number, number];
  color: string;
  metalness: number;
  roughness: number;
  opacity?: number;
  transparent?: boolean;
  clearcoat?: number;
  label: string;
  spec: string;
};

export type DeviceConfig = {
  slug: string;
  kind: "phone" | "laptop";
  bodyColor: string;
  components: ComponentConfig[];
};

export type PhonePhotoCrop = { x: number; y: number; width: number; height: number };
export type PhoneAppearance = {
  image: string;
  front?: PhonePhotoCrop;
  back?: PhonePhotoCrop;
};

// Crop coordinates refer to the existing paired product renders in /public/products.
export const PHONE_APPEARANCES: Record<string, PhoneAppearance> = {
  "iphone-15-pro-max": {
    image: "/products/iphone-15-pro-max-hero.webp",
    front: { x: 472, y: 23, width: 665, height: 1378 },
  },
  "galaxy-s24-ultra": {
    image: "/products/galaxy-s24-ultra.webp",
    front: { x: 326, y: 8, width: 268, height: 555 },
    back: { x: 17, y: 8, width: 269, height: 555 },
  },
  "pixel-8-pro": {
    image: "/products/pixel-8-pro.webp",
    front: { x: 399, y: 20, width: 254, height: 545 },
    back: { x: 45, y: 20, width: 262, height: 545 },
  },
  "iphone-13": {
    image: "/products/iphone-13.webp",
    back: { x: 17, y: 14, width: 271, height: 558 },
  },
};

const BATTERY_DARK = "#171b20";
const PCB_DARK = "#101a1d";
const GLASS = "#1a2030";

const phoneBase = (bodyColor: string, cameraLabel: string, cameraSpec: string, chipLabel: string, chipSpec: string): ComponentConfig[] => [
  {
    name: "rear-enclosure",
    geometry: "rounded",
    size: [2.4, 5.0, 0.15],
    offset: [0, 0, -0.2],
    explodedOffset: [0, 0, -2.8],
    color: bodyColor,
    metalness: 0.9,
    roughness: 0.12,
    clearcoat: 0.6,
    label: "Enclosure",
    spec: "Premium metal construction",
  },
  {
    name: "battery",
    geometry: "rounded",
    size: [2.0, 3.2, 0.12],
    offset: [0, -0.3, -0.05],
    explodedOffset: [3.2, -0.5, -1.2],
    color: BATTERY_DARK,
    metalness: 0.1,
    roughness: 0.8,
    label: "Battery",
    spec: "All-day battery life",
  },
  {
    name: "logic-board",
    geometry: "rounded",
    size: [1.8, 2.0, 0.06],
    offset: [0, 1.0, -0.05],
    explodedOffset: [-3.4, 1.2, -0.8],
    color: PCB_DARK,
    metalness: 0.3,
    roughness: 0.5,
    label: chipLabel,
    spec: chipSpec,
  },
  {
    name: "camera-module",
    geometry: "rounded",
    size: [1.2, 1.2, 0.3],
    offset: [0.4, 1.8, -0.35],
    explodedOffset: [-2.8, 3.2, -2.2],
    color: "#1a1a1c",
    metalness: 0.85,
    roughness: 0.1,
    label: cameraLabel,
    spec: cameraSpec,
  },
  {
    name: "display",
    geometry: "rounded",
    size: [2.4, 5.0, 0.08],
    offset: [0, 0, 0.06],
    explodedOffset: [0, 0, 2.8],
    color: GLASS,
    metalness: 0.1,
    roughness: 0.05,
    label: "Display",
    spec: "OLED display with vivid color",
  },
];

const laptopBase = (bodyColor: string, chipLabel: string, chipSpec: string): ComponentConfig[] => [
  {
    name: "chassis",
    geometry: "rounded",
    size: [5.6, 0.2, 3.6],
    offset: [0, -0.6, 0],
    explodedOffset: [0, -3.2, 0],
    color: bodyColor,
    metalness: 0.85,
    roughness: 0.15,
    clearcoat: 0.4,
    label: "Chassis",
    spec: "Premium unibody construction",
  },
  {
    name: "battery",
    geometry: "rounded",
    size: [4.8, 0.12, 2.8],
    offset: [0, -0.35, 0.1],
    explodedOffset: [3.8, -1.8, 0.5],
    color: BATTERY_DARK,
    metalness: 0.1,
    roughness: 0.8,
    label: "Battery",
    spec: "All-day battery life",
  },
  {
    name: "motherboard",
    geometry: "rounded",
    size: [3.6, 0.06, 2.4],
    offset: [0, -0.2, 0],
    explodedOffset: [-3.6, 0.5, -1.0],
    color: PCB_DARK,
    metalness: 0.3,
    roughness: 0.5,
    label: chipLabel,
    spec: chipSpec,
  },
  {
    name: "keyboard",
    geometry: "rounded",
    size: [4.8, 0.04, 2.0],
    offset: [0, -0.48, -0.4],
    explodedOffset: [0, 2.4, -2.0],
    color: "#2a2a2e",
    metalness: 0.4,
    roughness: 0.6,
    label: "Keyboard",
    spec: "Backlit keys with quiet mechanism",
  },
  {
    name: "display-panel",
    geometry: "rounded",
    size: [5.4, 3.6, 0.1],
    offset: [0, 1.5, -1.9],
    explodedOffset: [0, 3.0, -3.5],
    color: GLASS,
    metalness: 0.1,
    roughness: 0.05,
    opacity: 0.85,
    transparent: true,
    label: "Display",
    spec: "High-resolution panel",
  },
];

export const DEVICE_CONFIGS: Record<string, DeviceConfig> = {
  "iphone-15-pro-max": {
    slug: "iphone-15-pro-max",
    kind: "phone",
    bodyColor: "#3F4A5E",
    components: phoneBase("#3F4A5E", "48MP Camera", "Triple lens · 5x optical zoom", "A17 Pro", "3nm chip · 6-core GPU"),
  },
  "galaxy-s24-ultra": {
    slug: "galaxy-s24-ultra",
    kind: "phone",
    bodyColor: "#8E8A84",
    components: phoneBase("#8E8A84", "200MP Camera", "Quad lens · 5x telephoto", "Snapdragon 8 Gen 3", "4nm · AI-powered"),
  },
  "pixel-8-pro": {
    slug: "pixel-8-pro",
    kind: "phone",
    bodyColor: "#26272A",
    components: phoneBase("#26272A", "50MP Camera", "Triple lens · AI photo", "Tensor G3", "Google AI chip"),
  },
  "iphone-13": {
    slug: "iphone-13",
    kind: "phone",
    bodyColor: "#1E242C",
    components: phoneBase("#1E242C", "12MP Camera", "Dual lens · cinematic", "A15 Bionic", "5nm · 6-core CPU"),
  },
  "galaxy-z-flip5": {
    slug: "galaxy-z-flip5",
    kind: "phone",
    bodyColor: "#3A3B3E",
    components: phoneBase("#3A3B3E", "12MP Camera", "Dual lens · FlexCam", "Snapdragon 8 Gen 2", "Foldable · flex mode"),
  },
  "macbook-pro-14-m3": {
    slug: "macbook-pro-14-m3",
    kind: "laptop",
    bodyColor: "#2A2A2C",
    components: laptopBase("#2A2A2C", "Apple M3 Pro", "11-core CPU · 14-core GPU"),
  },
  "macbook-air-m2": {
    slug: "macbook-air-m2",
    kind: "laptop",
    bodyColor: "#D9DCE2",
    components: laptopBase("#D9DCE2", "Apple M2", "8-core CPU · 10-core GPU"),
  },
  "dell-xps-13-plus": {
    slug: "dell-xps-13-plus",
    kind: "laptop",
    bodyColor: "#4A4D52",
    components: laptopBase("#4A4D52", "Core i7-1360P", "12-core · Intel Iris Xe"),
  },
  "hp-spectre-x360-14": {
    slug: "hp-spectre-x360-14",
    kind: "laptop",
    bodyColor: "#3E5468",
    components: laptopBase("#3E5468", "Core Ultra 7", "AI-accelerated · Arc GPU"),
  },
};

export function getDeviceConfig(slug: string): DeviceConfig | undefined {
  return DEVICE_CONFIGS[slug];
}
