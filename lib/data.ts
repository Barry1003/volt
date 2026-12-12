export type Condition = "NEW" | "UK USED" | "REFURBISHED";
export type Kind = "phone" | "laptop";

export type Color = { name: string; hex: string };

export type Product = {
  slug: string;
  kind: Kind;
  brand: string;
  name: string;
  specs: string;
  price: number;
  old: number;
  condition: Condition;
  storage: string;
  colors: Color[];
  /** The cover photo: cards, cart, hero. */
  image: string;
  /**
   * Every photo of the product in the order the viewer turns through them: front, back, sides, top, bottom.
   * The first is the cover. Missing: just `image`. Uploaded in the console (lib/catalogue.ts).
   */
  photos?: string[];
  /** Storage sizes and what each adds, naira. Missing: the built-in ladder (storagesFor). */
  storages?: Storage[];
  /** Naira off for the Good grade. Missing: GOOD_OFF. */
  goodOff?: number;
  /** Spec sheet and box contents saved in the console (built-in ones not edited there use `details`). */
  sheet?: { specs: [string, string][]; box: string[] };
  /** Added in the console, not built in. */
  custom?: boolean;
};

export type Storage = { id: string; delta: number };

export const products: Product[] = [
  {
    slug: "iphone-15-pro-max",
    kind: "phone",
    brand: "Apple",
    name: "iPhone 15 Pro Max",
    specs: '256GB · A17 Pro · 6.7"',
    price: 1250000,
    old: 1390000,
    condition: "UK USED",
    storage: "256GB",
    colors: [
      { name: "Blue Titanium", hex: "#3F4A5E" },
      { name: "Natural Titanium", hex: "#BDB6A8" },
      { name: "White Titanium", hex: "#ECEDEA" },
      { name: "Black Titanium", hex: "#2B2C2E" },
    ],
    image: "/products/iphone-15-pro-max.webp",
  },
  {
    slug: "macbook-air-m2",
    kind: "laptop",
    brand: "Apple",
    name: 'MacBook Air 13" M2',
    specs: '8GB · 256GB SSD · 13.6"',
    price: 980000,
    old: 1150000,
    condition: "UK USED",
    storage: "256GB",
    colors: [
      { name: "Silver", hex: "#D9DCE2" },
      { name: "Midnight", hex: "#2C3341" },
      { name: "Starlight", hex: "#E8DFD2" },
    ],
    image: "/products/macbook-air-m2.webp",
  },
  {
    slug: "galaxy-s24-ultra",
    kind: "phone",
    brand: "Samsung",
    name: "Galaxy S24 Ultra",
    specs: '512GB · 12GB RAM · 6.8"',
    price: 1420000,
    old: 1560000,
    condition: "NEW",
    storage: "512GB",
    colors: [
      { name: "Titanium Gray", hex: "#8E8A84" },
      { name: "Titanium Black", hex: "#2E2E30" },
      { name: "Titanium Violet", hex: "#5B5468" },
    ],
    image: "/products/galaxy-s24-ultra.webp",
  },
  {
    slug: "dell-xps-13-plus",
    kind: "laptop",
    brand: "Dell",
    name: "XPS 13 Plus",
    specs: "Core i7 · 16GB · 512GB",
    price: 870000,
    old: 1020000,
    condition: "REFURBISHED",
    storage: "512GB",
    colors: [
      { name: "Graphite", hex: "#4A4D52" },
      { name: "Platinum", hex: "#D7D8DA" },
    ],
    image: "/products/dell-xps-13-plus.webp",
  },
  {
    slug: "pixel-8-pro",
    kind: "phone",
    brand: "Google",
    name: "Pixel 8 Pro",
    specs: '128GB · Tensor G3 · 6.7"',
    price: 690000,
    old: 780000,
    condition: "UK USED",
    storage: "128GB",
    colors: [
      { name: "Porcelain", hex: "#E9E1D4" },
      { name: "Obsidian", hex: "#26272A" },
      { name: "Bay", hex: "#8FB4D6" },
    ],
    image: "/products/pixel-8-pro.webp",
  },
  {
    slug: "hp-spectre-x360-14",
    kind: "laptop",
    brand: "HP",
    name: "Spectre x360 14",
    specs: "Core Ultra 7 · 16GB · 1TB",
    price: 1100000,
    old: 1240000,
    condition: "NEW",
    storage: "1TB",
    colors: [
      { name: "Slate Blue", hex: "#3E5468" },
      { name: "Nightfall Black", hex: "#25262A" },
    ],
    image: "/products/hp-spectre-x360-14.webp",
  },
  {
    slug: "iphone-13",
    kind: "phone",
    brand: "Apple",
    name: "iPhone 13",
    specs: '128GB · A15 · 6.1"',
    price: 420000,
    old: 495000,
    condition: "UK USED",
    storage: "128GB",
    colors: [
      { name: "Midnight", hex: "#1E242C" },
      { name: "Blue", hex: "#3B5E8A" },
      { name: "Starlight", hex: "#F0E9DF" },
    ],
    image: "/products/iphone-13.webp",
  },
  {
    slug: "macbook-pro-14-m3",
    kind: "laptop",
    brand: "Apple",
    name: 'MacBook Pro 14" M3',
    specs: '18GB · 512GB SSD · 14.2"',
    price: 2450000,
    old: 2690000,
    condition: "NEW",
    storage: "512GB",
    colors: [
      { name: "Space Black", hex: "#2A2A2C" },
      { name: "Silver", hex: "#D9DCE2" },
    ],
    image: "/products/macbook-pro-14-m3.webp",
  },
  {
    slug: "galaxy-z-flip5",
    kind: "phone",
    brand: "Samsung",
    name: "Galaxy Z Flip5",
    specs: '256GB · 8GB RAM · 6.7"',
    price: 890000,
    old: 990000,
    condition: "NEW",
    storage: "256GB",
    colors: [
      { name: "Lavender", hex: "#D9CBEA" },
      { name: "Mint", hex: "#CFE6D6" },
      { name: "Graphite", hex: "#3A3B3E" },
    ],
    image: "/products/galaxy-z-flip5.webp",
  },
];

export const getProduct = (slug: string) => products.find((p) => p.slug === slug);

export const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");

/** Short form for tight spaces: ₦1.25m, ₦250k */
export const nairaShort = (n: number) => {
  if (n >= 1_000_000) return "₦" + +(n / 1_000_000).toFixed(2) + "m";
  if (n >= 1000) return "₦" + Math.round(n / 1000) + "k";
  return naira(n);
};

export const FREE_DELIVERY_FROM = 500_000;
export const DELIVERY_FEE = 3_500;
export const EXPRESS_FEE = 5_000;
export const careFor = (kind: Kind) => (kind === "phone" ? 45_000 : 60_000);

export const conditionLabel: Record<Condition, string> = {
  NEW: "New",
  "UK USED": "UK used",
  REFURBISHED: "Refurbished",
};

/** Condition grades offered on the product page, as price offsets from the listed price. */
export const grades = [
  { id: "new", label: "Brand new", note: "Sealed box, maker’s warranty", delta: 140_000, warranty: "1-year warranty", badge: "NEW" },
  { id: "excellent", label: "Excellent", note: "UK used · no marks · battery 90%+", delta: 0, warranty: "6-month warranty", badge: "UK USED · GRADE A" },
  { id: "good", label: "Good", note: "Light marks · battery 85%+", delta: -130_000, warranty: "6-month warranty", badge: "UK USED · GRADE B" },
] as const;

/** Grades a listing can be bought in: a sealed new device is only "Brand new"; used and refurbished ones are Excellent or Good. */
export const gradesFor = (condition: Condition) => grades.filter((g) => (condition === "NEW" ? g.id === "new" : g.id !== "new"));

/** What the Good grade takes off a built-in listing. */
export const GOOD_OFF = 130_000;

/** Price of a grade for the smallest storage. `price` is the best grade sold: Brand new, or Excellent for used. */
export const gradePrice = (p: Pick<Product, "price" | "goodOff">, grade: string) => (grade === "good" ? p.price - (p.goodOff ?? GOOD_OFF) : p.price);

/** Every photo of a product, cover first. */
export const photosOf = (p: Pick<Product, "image" | "photos">) => (p.photos?.length ? p.photos : [p.image]);

/** Spec sheet, box contents and anatomy callouts for the product page. */
export function sheetFor(p: Product): { specs: [string, string][]; box: string[]; anatomy: [string, string][] } {
  const d = details[p.slug];
  if (d && !p.sheet) return d;
  const specs = p.sheet?.specs ?? [];
  return { specs, box: p.sheet?.box ?? [], anatomy: specs.slice(0, 6) };
}

/** The grade label a product is added to the cart with when no grade was chosen (cards, hero). */
export const defaultGrade = (condition: Condition) => gradesFor(condition)[0].label;

/** Warranty that comes with a grade label in the cart. */
export const warrantyFor = (gradeLabel: string) => (gradeLabel === "Brand new" ? "1-year warranty" : "6-month warranty");

const STORAGE_LADDER = ["128GB", "256GB", "512GB", "1TB"];

/** Storage sizes a listing is sold in: its own list, or its own size and up to two above it, each step ₦180,000 more. */
export const storagesFor = (p: Pick<Product, "storage" | "storages">): Storage[] => {
  if (p.storages?.length) return p.storages;
  const start = Math.max(0, STORAGE_LADDER.indexOf(p.storage));
  return STORAGE_LADDER.slice(start, start + 3).map((id, k) => ({ id, delta: k * 180_000 }));
};

export type HeroSlide = {
  slug: string;
  eyebrow: string;
  name: string;
  subtitle: string;
  condition: string;
  price: number;
  old: number;
  image: string;
  glow: string;
  specs: [string, string][];
};

export const heroSlides: HeroSlide[] = [
  {
    slug: "macbook-pro-14-m3",
    eyebrow: "Trending #1 · Laptops",
    name: 'MacBook Pro 14"',
    subtitle: "M3 Pro chip. Space Black.",
    condition: "Brand new · 1-year warranty",
    price: 2450000,
    old: 2690000,
    image: "/products/macbook-pro-14-hero.webp",
    glow: "#C9FF3C",
    specs: [
      ["Chip", "Apple M3 Pro · 11-core CPU"],
      ["Display", '14.2" Liquid Retina XDR'],
      ["Memory", "18GB unified · 512GB SSD"],
      ["Battery", "Up to 18 hours"],
    ],
  },
  {
    slug: "iphone-15-pro-max",
    eyebrow: "Trending #2 · Phones",
    name: "iPhone 15 Pro Max",
    subtitle: "Titanium. Blue finish.",
    condition: "UK used · Grade A · 6-month warranty",
    price: 1250000,
    old: 1390000,
    image: "/products/iphone-15-pro-max-hero.webp",
    glow: "#5B7BFF",
    specs: [
      ["Camera", "48MP main · 5x telephoto"],
      ["Chip", "A17 Pro · 6-core GPU"],
      ["Display", '6.7" ProMotion 120Hz'],
      ["Battery", "Up to 29 hours video"],
    ],
  },
  {
    slug: "galaxy-s24-ultra",
    eyebrow: "Trending #3 · Phones",
    name: "Galaxy S24 Ultra",
    subtitle: "Titanium Gray. S Pen inside.",
    condition: "Brand new · 1-year warranty",
    price: 1420000,
    old: 1560000,
    image: "/products/galaxy-s24-ultra.webp",
    glow: "#C9B98F",
    specs: [
      ["Camera", "200MP main · 5x zoom"],
      ["Chip", "Snapdragon 8 Gen 3"],
      ["Display", '6.8" QHD+ 120Hz'],
      ["Battery", "5000mAh · 45W charging"],
    ],
  },
];

export const repairProblems = [
  { id: "screen", label: "Cracked screen", price: 85_000, hours: 2 },
  { id: "battery", label: "Battery drains fast", price: 45_000, hours: 1 },
  { id: "charging", label: "Not charging", price: 30_000, hours: 1 },
  { id: "back", label: "Back glass", price: 60_000, hours: 3 },
  { id: "camera", label: "Camera", price: 55_000, hours: 2 },
  { id: "audio", label: "Speaker or mic", price: 25_000, hours: 1 },
  { id: "water", label: "Water damage", price: 0, hours: 0, note: "Free diagnosis first" },
  { id: "other", label: "Something else", price: 0, hours: 0, note: "Tell us at drop-off" },
] as const;

export const repairModels: Record<string, string[]> = {
  phone: ["iPhone 15 Pro Max", "iPhone 14 Pro", "iPhone 13 Pro", "iPhone 13", "iPhone 12", "Galaxy S24 Ultra", "Galaxy S23", "Galaxy A54", "Pixel 8 Pro", "Tecno Camon 20", "Infinix Note 30"],
  laptop: ['MacBook Air 13" M2', 'MacBook Pro 14" M3', "Dell XPS 13 Plus", "HP Spectre x360 14", "HP EliteBook 840", "Lenovo ThinkPad X1"],
  tablet: ["iPad Pro 11", "iPad Air", "iPad 10th gen", "Galaxy Tab S9"],
};

export const repairSlots = ["10:00am", "11:30am", "1:00pm", "2:30pm", "4:00pm", "5:30pm"];
export const fullSlots = new Set(["10:00am"]);

export const STORE_ADDRESS = "21 Ikorodu Road";

/** Product page details: anatomy callouts (left 3, right 3) and the spec sheet. */
export const details: Record<string, { anatomy: [string, string][]; specs: [string, string][]; box: string[] }> = {
  "iphone-15-pro-max": {
    anatomy: [["Camera", "48MP main · 5x telephoto"], ["Chip", "A17 Pro · 6-core GPU"], ["Build", "Grade 5 titanium frame"], ["Display", '6.7" Super Retina XDR · 120Hz'], ["Battery", "Health 92% · tested 26 Nov"], ["Port", "USB-C · fast charging"]],
    specs: [["Display", '6.7" OLED, 2796 × 1290, 120Hz'], ["Chip", "A17 Pro"], ["Storage", "256GB"], ["Cameras", "48MP main, 12MP ultra wide, 12MP 5x"], ["Battery", "Up to 29 hours video"], ["Weight", "221 g"]],
    box: ["iPhone 15 Pro Max", "USB-C charge cable (1 m)", "Volt screen protector, fitted", "SIM tool", "Volt warranty card"],
  },
  "galaxy-s24-ultra": {
    anatomy: [["Camera", "200MP main · 5x zoom"], ["Chip", "Snapdragon 8 Gen 3"], ["S Pen", "Built in, docks inside"], ["Display", '6.8" QHD+ · 120Hz'], ["Battery", "5000mAh · new"], ["Port", "USB-C · 45W charging"]],
    specs: [["Display", '6.8" AMOLED, 3120 × 1440, 120Hz'], ["Chip", "Snapdragon 8 Gen 3"], ["Memory", "12GB RAM · 512GB"], ["Cameras", "200MP main, 50MP 5x, 10MP 3x, 12MP wide"], ["Battery", "5000mAh"], ["Weight", "232 g"]],
    box: ["Galaxy S24 Ultra", "USB-C cable", "S Pen (built in)", "SIM tool", "Volt warranty card"],
  },
  "pixel-8-pro": {
    anatomy: [["Camera", "50MP main · 5x telephoto"], ["Chip", "Google Tensor G3"], ["Build", "Matte glass back"], ["Display", '6.7" Super Actua · 120Hz'], ["Battery", "Health 91% · tested 25 Nov"], ["Sensor", "Built-in thermometer"]],
    specs: [["Display", '6.7" LTPO OLED, 120Hz'], ["Chip", "Tensor G3"], ["Memory", "12GB RAM · 128GB"], ["Cameras", "50MP main, 48MP ultra wide, 48MP 5x"], ["Battery", "5050mAh"], ["Weight", "213 g"]],
    box: ["Pixel 8 Pro", "USB-C cable", "Volt screen protector, fitted", "SIM tool", "Volt warranty card"],
  },
  "iphone-13": {
    anatomy: [["Camera", "Dual 12MP · Night mode"], ["Chip", "A15 Bionic"], ["Build", "Aluminium and glass"], ["Display", '6.1" Super Retina XDR'], ["Battery", "Health 88% · tested 24 Nov"], ["Port", "Lightning"]],
    specs: [["Display", '6.1" OLED, 2532 × 1170'], ["Chip", "A15 Bionic"], ["Storage", "128GB"], ["Cameras", "12MP main, 12MP ultra wide"], ["Battery", "Up to 19 hours video"], ["Weight", "174 g"]],
    box: ["iPhone 13", "USB-C to Lightning cable", "Volt screen protector, fitted", "SIM tool", "Volt warranty card"],
  },
  "galaxy-z-flip5": {
    anatomy: [["Cover screen", '3.4" Flex Window'], ["Chip", "Snapdragon 8 Gen 2"], ["Hinge", "Gapless Flex Hinge"], ["Display", '6.7" foldable · 120Hz'], ["Battery", "3700mAh · new"], ["Port", "USB-C · 25W charging"]],
    specs: [["Main display", '6.7" foldable AMOLED, 120Hz'], ["Cover display", '3.4" AMOLED'], ["Memory", "8GB RAM · 256GB"], ["Cameras", "12MP main, 12MP ultra wide"], ["Battery", "3700mAh"], ["Weight", "187 g"]],
    box: ["Galaxy Z Flip5", "USB-C cable", "SIM tool", "Volt warranty card"],
  },
  "macbook-air-m2": {
    anatomy: [["Display", '13.6" Liquid Retina'], ["Chip", "Apple M2 · 8-core CPU"], ["Build", "11.3 mm aluminium"], ["Battery", "Cycle count 84 · tested 26 Nov"], ["Keyboard", "Magic Keyboard · Touch ID"], ["Ports", "MagSafe · 2× Thunderbolt"]],
    specs: [["Display", '13.6" Liquid Retina, 2560 × 1664'], ["Chip", "Apple M2"], ["Memory", "8GB unified · 256GB SSD"], ["Battery", "Up to 18 hours"], ["Ports", "MagSafe 3, 2× Thunderbolt, headphone jack"], ["Weight", "1.24 kg"]],
    box: ["MacBook Air 13\" M2", "30W USB-C charger", "USB-C to MagSafe 3 cable", "Volt warranty card"],
  },
  "macbook-pro-14-m3": {
    anatomy: [["Display", '14.2" Liquid Retina XDR'], ["Chip", "M3 Pro · 11-core CPU"], ["Build", "Space Black aluminium"], ["Battery", "Up to 18 hours · new"], ["Memory", "18GB unified · 512GB"], ["Ports", "HDMI · SD · 3× Thunderbolt"]],
    specs: [["Display", '14.2" XDR, 3024 × 1964, 120Hz'], ["Chip", "Apple M3 Pro"], ["Memory", "18GB unified · 512GB SSD"], ["Battery", "Up to 18 hours"], ["Ports", "3× Thunderbolt 4, HDMI, SDXC, MagSafe 3"], ["Weight", "1.61 kg"]],
    box: ['MacBook Pro 14" M3', "70W USB-C charger", "USB-C to MagSafe 3 cable", "Volt warranty card"],
  },
  "dell-xps-13-plus": {
    anatomy: [["Display", '13.4" 3.5K OLED touch'], ["Chip", "Intel Core i7 · 12th gen"], ["Touch row", "Capacitive function keys"], ["Battery", "New battery fitted"], ["Trackpad", "Seamless haptic glass"], ["Ports", "2× Thunderbolt 4"]],
    specs: [["Display", '13.4" OLED, 3456 × 2160, touch'], ["Chip", "Intel Core i7-1260P"], ["Memory", "16GB · 512GB SSD"], ["Battery", "55Wh, replaced 20 Nov"], ["Ports", "2× Thunderbolt 4"], ["Weight", "1.26 kg"]],
    box: ["Dell XPS 13 Plus", "60W USB-C charger", "USB-C to 3.5 mm adapter", "Volt warranty card"],
  },
  "hp-spectre-x360-14": {
    anatomy: [["Display", '14" 2.8K OLED · 120Hz'], ["Chip", "Intel Core Ultra 7"], ["Hinge", "360° convertible"], ["Battery", "Up to 13 hours · new"], ["Pen", "HP Rechargeable MPP2.0 included"], ["Ports", "2× Thunderbolt 4 · USB-A"]],
    specs: [["Display", '14" OLED touch, 2880 × 1800, 120Hz'], ["Chip", "Intel Core Ultra 7 155H"], ["Memory", "16GB · 1TB SSD"], ["Battery", "68Wh"], ["Ports", "2× Thunderbolt 4, USB-A, headphone jack"], ["Weight", "1.44 kg"]],
    box: ["HP Spectre x360 14", "65W USB-C charger", "HP stylus pen", "Volt warranty card"],
  },
};

/** Bigger photo used in the product page anatomy section, if we have one. */
export const anatomyImage: Record<string, string> = {
  "iphone-15-pro-max": "/products/iphone-15-pro-max-hero.webp",
  "macbook-pro-14-m3": "/products/macbook-pro-14-hero.webp",
};
