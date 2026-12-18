"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { removeProduct, saveProduct } from "@/app/console/product-actions";
import { Icon } from "@/components/icons";
import { ProductCard } from "@/components/ProductCard";
import { conditionLabel, naira, type Kind, type Product } from "@/lib/data";
import { photoUrl } from "@/lib/photo-rules";
import { ANGLES, checkDraft, CONDITIONS, MAX_PHOTOS, normalizeStorage, parseNaira, SPEC_KEYS, type DraftErrors, type ProductDraft } from "@/lib/product-draft";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { Choice, ChoiceButton, Labelled } from "./fields";

const STORAGE_PICKS = ["64GB", "128GB", "256GB", "512GB", "1TB", "2TB"];
const COLOR_PICKS = [
  { name: "Black", hex: "#1f2023" },
  { name: "White", hex: "#eeeeea" },
  { name: "Silver", hex: "#d9dce2" },
  { name: "Space Grey", hex: "#5d6067" },
  { name: "Gold", hex: "#e3cfa7" },
  { name: "Blue", hex: "#3b5e8a" },
  { name: "Green", hex: "#5d7a66" },
  { name: "Purple", hex: "#6c5b7f" },
  { name: "Pink", hex: "#efc9cf" },
  { name: "Red", hex: "#b3262f" },
];

type Tile = { key: string; url: string } | { id: string; preview: string; error?: string };

/**
 * Add a product to the shop, or change one: photos of every side, what it is, prices, colours and sizes, specs.
 * The card on the right is the shop's own card, so staff see exactly what customers will.
 */
export function ProductForm({
  initial,
  slug,
  builtIn = false,
  edited = false,
  unitCount = 0,
  builtInImage,
}: {
  initial: ProductDraft;
  /** Set when changing a product that is already in the shop. */
  slug?: string;
  /** A product from lib/data.ts (it can be reset, not deleted). */
  builtIn?: boolean;
  /** For a built-in product: it has changes saved in the console. */
  edited?: boolean;
  unitCount?: number;
  /** Shown while a built-in product has no uploaded photos. */
  builtInImage?: string;
}) {
  const router = useRouter();
  const [d, setD] = useState<ProductDraft>(initial);
  const [tiles, setTiles] = useState<Tile[]>(initial.photos.map((key) => ({ key, url: photoUrl(key) })));
  const [errors, setErrors] = useState<DraftErrors>({});
  const [tried, setTried] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const set = <K extends keyof ProductDraft>(k: K, v: ProductDraft[K]) => {
    setD((x) => ({ ...x, [k]: v }));
    setSaved(false);
  };

  const keys = tiles.flatMap((t) => ("key" in t ? [t.key] : []));
  const uploading = tiles.some((t) => "id" in t && !t.error);
  const draft: ProductDraft = { ...d, photos: keys };
  // Once a save has been tried, errors follow the typing so they clear as soon as they are fixed.
  const live = tried ? checkDraft(draft).errors : errors;
  const used = d.condition !== "NEW";

  const submit = () => {
    setTried(true);
    setError("");
    const check = checkDraft(draft);
    setErrors(check.errors);
    if (!check.row) return focusFirstError();
    start(async () => {
      const r = await saveProduct(draft, slug).catch(() => ({ ok: false as const, errors: {}, error: "That didn't save. Check your connection and try again." }));
      if (!r.ok) {
        setErrors(r.errors);
        setError(r.error ?? "");
        return focusFirstError();
      }
      setSaved(true);
      if (!slug) router.push(`/console/products?added=${r.slug}`);
      else router.refresh();
    });
  };

  const remove = () =>
    start(async () => {
      const r = await removeProduct(slug!);
      if (!r.ok) return setError(r.error);
      router.push("/console/products");
    });

  const preview: Product = {
    slug: slug ?? "preview",
    kind: d.kind,
    brand: d.brand.trim() || "Brand",
    name: d.name.trim() || "Product name",
    specs: [normalizeStorage(d.storages[0]?.id ?? ""), ...d.specs.filter(([, v]) => v.trim()).slice(0, 2).map(([, v]) => v.split(",")[0])].filter(Boolean).join(" · "),
    price: d.price ?? 0,
    old: d.old ?? d.price ?? 0,
    condition: d.condition,
    storage: normalizeStorage(d.storages[0]?.id ?? ""),
    colors: d.colors.length ? d.colors : [{ name: "–", hex: "#d9dce2" }],
    image: tiles[0] && "key" in tiles[0] ? tiles[0].url : (builtInImage ?? "/products/placeholder.svg"),
  };
  const missing = [
    !keys.length && !builtInImage && "photos",
    !d.name.trim() && "a name",
    !d.price && "a price",
    !d.colors.length && "a colour",
  ].filter(Boolean) as string[];

  const steps = [
    { title: "Photos", sub: "Every side, cover first", icon: "camera" as const, done: keys.length > 0 || !!builtInImage },
    { title: "What it is", sub: "Type, brand, name, condition", icon: d.kind, done: !!d.brand.trim() && d.name.trim().length > 1 },
    { title: "Price", sub: used ? "Excellent and Good grades" : "Price for the smallest size", icon: "cash" as const, done: !!d.price && (!used || !!d.goodPrice) },
    { title: "Colours and sizes", sub: "What customers pick from", icon: "grid" as const, done: d.colors.length > 0 && d.storages.some((x) => x.id.trim()) },
    { title: "Specs and box", sub: "Spec sheet and box contents", icon: "list" as const, done: d.specs.some(([, v]) => v.trim()) },
  ];
  const doneCount = steps.filter((x) => x.done).length;
  const pct = Math.round((doneCount / steps.length) * 100);
  const [current, setCurrent] = useState(1);
  useEffect(() => {
    // The step whose card is nearest the top of the screen is the one being worked on.
    const els = steps.map((_, k) => document.getElementById(`step-${k + 1}`)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setCurrent(Number(top.target.id.slice(5)));
      },
      { rootMargin: "-80px 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const goTo = (n: number) => {
    setCurrent(n);
    document.getElementById(`step-${n}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="grid gap-5 px-4 py-4 pb-28 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6 lg:px-8 lg:py-6 lg:pb-0"
    >
      <div className="flex min-w-0 flex-col gap-5">
        <Photos tiles={tiles} setTiles={(f) => (setTiles(f), setSaved(false))} slug={slug} error={live.photos} builtInImage={builtInImage} />

        <Section n={2} title="What it is">
          <Choice label="Type">
            {(["phone", "laptop"] as Kind[]).map((k) => (
              <ChoiceButton
                key={k}
                on={d.kind === k}
                onClick={() => {
                  // Swap the empty spec lines for the other type's; anything typed stays.
                  const typed = d.specs.filter(([, v]) => v.trim());
                  setD((x) => ({ ...x, kind: k, specs: typed.length ? x.specs : SPEC_KEYS[k].map((s) => [s, ""]) }));
                }}
              >
                <Icon name={k} size={16} />
                {k === "phone" ? "Phone" : "Laptop"}
              </ChoiceButton>
            ))}
          </Choice>
          <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
            <Labelled label="Brand" error={live.brand}>
              {(a) => <input {...a} className="input" value={d.brand} onChange={(e) => set("brand", e.target.value)} placeholder="Samsung" autoComplete="off" />}
            </Labelled>
            <Labelled label="Name" error={live.name} hint={slug ? undefined : "As customers search for it, without the brand."}>
              {(a) => <input {...a} className="input" value={d.name} onChange={(e) => set("name", e.target.value)} placeholder="Galaxy A55 5G" autoComplete="off" />}
            </Labelled>
          </div>
          <Choice label="Condition" hint={used ? "Sold in two grades, Excellent and Good." : "Sold sealed, with the maker's warranty."}>
            {CONDITIONS.map((c) => (
              <ChoiceButton key={c} on={d.condition === c} onClick={() => set("condition", c)}>
                {conditionLabel[c]}
              </ChoiceButton>
            ))}
          </Choice>
        </Section>

        <Section n={3} title="Price" sub={`For the smallest storage size. Bigger sizes add to it (section 4).`}>
          <div className="grid gap-4 sm:grid-cols-3">
            <NairaField label={used ? "Excellent grade" : "Price"} value={d.price} onChange={(v) => set("price", v)} error={live.price} />
            {used && <NairaField label="Good grade" value={d.goodPrice} onChange={(v) => set("goodPrice", v)} error={live.goodPrice} hint="Light marks, battery 85%+" />}
            <NairaField label="Was (optional)" value={d.old} onChange={(v) => set("old", v)} error={live.old} hint="Shows as a saving" />
          </div>
        </Section>

        <Section n={4} title="Colours and sizes" sub="Customers pick from these, and units are added in them.">
          <Colours colors={d.colors} setColors={(c) => set("colors", c)} error={live.colors} />
          <Storages storages={d.storages} setStorages={(s) => set("storages", s)} error={live.storages} base={d.price} />
        </Section>

        <Section n={5} title="Specs and box" sub="The first lines also show as callouts round the photo on the product page.">
          <Specs specs={d.specs} setSpecs={(s) => set("specs", s)} error={live.specs} />
          <Labelled label="In the box" hint="One item per line.">
            {(a) => (
              <textarea
                {...a}
                rows={4}
                className="input min-h-28 py-2.5 leading-6"
                value={d.box.join("\n")}
                onChange={(e) => set("box", e.target.value.split("\n"))}
                placeholder={`${d.name.trim() || "Phone"}\nUSB-C cable\nSIM tool`}
              />
            )}
          </Labelled>
        </Section>
        {/* Step bar: where you are, back and forward through the steps, and save. On phones it sits above the console tab bar. */}
        <div className="fixed inset-x-0 bottom-[calc(57px+env(safe-area-inset-bottom))] z-30 flex flex-col gap-2 border-t border-line bg-page/95 px-4 py-3 backdrop-blur-sm lg:sticky lg:bottom-0 lg:-mx-6 lg:mt-1 lg:px-6 lg:py-4">
          {error && (
            <p role="alert" className="text-[13px] font-medium text-danger">
              {error}
            </p>
          )}
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2.5 sm:flex">
              <span className="rounded-md bg-action px-2 py-0.5 text-xs font-bold text-on-action">Step {current}</span>
              <span className="text-sm text-muted">{steps[current - 1].title}</span>
            </span>
            <span className="hidden flex-1 truncate text-[13px] text-muted xl:block" aria-live="polite">
              {uploading ? "Photos are still uploading…" : missing.length ? `Still needs ${list(missing)}.` : saved ? "Saved. The shop shows it now." : slug ? "Changes show in the shop as soon as you save." : "It goes on sale as soon as you add it."}
            </span>
            <div className="ml-auto flex flex-1 gap-2 sm:flex-none">
              {current > 1 ? (
                <button type="button" onClick={() => goTo(current - 1)} className="btn btn-outline hidden px-4 text-sm sm:inline-flex">
                  Previous
                </button>
              ) : (
                <Link href={slug ? `/console/products/${slug}` : "/console/products"} className="btn btn-outline px-4 text-sm">
                  {saved ? "Done" : "Cancel"}
                </Link>
              )}
              {current < steps.length && (
                <button type="button" onClick={() => goTo(current + 1)} className="btn btn-outline hidden px-4 text-sm sm:inline-flex">
                  Next step
                </button>
              )}
              <button type="submit" disabled={pending || uploading} className="btn btn-primary flex-1 px-4 text-sm disabled:opacity-50 sm:flex-none">
                {pending ? "Saving…" : uploading ? "Uploading photos…" : slug ? (saved ? "Saved" : "Save changes") : "Add to the shop"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Progress rail: how far the setup is, each step (tap to jump), and the shop's own card as a preview */}
      <aside className="flex flex-col gap-4 lg:sticky lg:top-22 lg:max-h-[calc(100vh-104px)] lg:self-start lg:overflow-y-auto">
        <div className="card flex flex-col gap-5 p-5">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">Progress</span>
              <span className="num font-semibold">{pct}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-plate">
              <div className="h-full rounded-full bg-action transition-[width] duration-300" style={{ width: `${pct}%` }} />
            </div>
            <div className="flex items-center justify-between text-xs text-muted">
              <span>
                {doneCount} of {steps.length} steps complete
              </span>
              <span>{saved ? "Saved" : slug ? "Editing" : "Not added yet"}</span>
            </div>
          </div>
          <ol className="flex flex-col">
            {steps.map((st, k) => {
              const n = k + 1;
              const on = n === current;
              return (
                <li key={st.title} className="flex gap-3">
                  <span className="flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() => goTo(n)}
                      aria-label={`Go to step ${n}: ${st.title}`}
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border transition-colors ${on ? "border-action bg-action text-on-action" : st.done ? "border-line bg-plate text-ink" : "border-line text-muted hover:bg-ground"}`}
                    >
                      <Icon name={st.done && !on ? "check" : st.icon} size={17} strokeWidth={st.done && !on ? 2.4 : 1.8} />
                    </button>
                    {n < steps.length && <span className="my-1 w-px flex-1 bg-line" style={{ minHeight: 18 }} />}
                  </span>
                  <button type="button" onClick={() => goTo(n)} className="flex flex-col items-start pb-4 pt-0.5 text-left">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Step {n}</span>
                    <span className={`text-sm ${on ? "font-semibold text-ink" : "text-ink-2"}`}>{st.title}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="flex flex-col gap-2.5">
          <p className="label">In the shop</p>
          <div inert className="w-full max-w-[300px] self-center lg:max-w-none">
            <ProductCard product={preview} />
          </div>
        </div>
        {slug && (
          <div className="flex flex-col gap-2 text-[13px] text-muted">
            <Link href={`/product/${slug}`} target="_blank" className="font-bold text-accent">
              Open its page in the shop ↗
            </Link>
            {(!builtIn || edited || initial.photos.length > 0) &&
              (confirmRemove ? (
                <span className="flex flex-wrap items-center gap-2">
                  {builtIn ? "Go back to the built-in name, prices and photo?" : "Delete this product for good?"}
                  <button type="button" onClick={remove} disabled={pending} className="btn btn-danger min-h-9 px-3 text-[13px]">
                    {builtIn ? "Reset it" : "Delete"}
                  </button>
                  <button type="button" onClick={() => setConfirmRemove(false)} className="font-semibold underline underline-offset-4">
                    Keep it
                  </button>
                </span>
              ) : builtIn || unitCount === 0 ? (
                <button type="button" onClick={() => setConfirmRemove(true)} className="self-start font-semibold text-danger underline decoration-danger/30 underline-offset-4">
                  {builtIn ? "Reset to the built-in details" : "Delete this product"}
                </button>
              ) : (
                <span>It has {unitCount} unit{unitCount === 1 ? "" : "s"} in the system, so it can{"'"}t be deleted. Take it off sale on the Products list instead.</span>
              ))}
          </div>
        )}
      </aside>
    </form>
  );

  function focusFirstError() {
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"], [data-error="true"]')?.scrollIntoView({ block: "center", behavior: "smooth" }));
  }
}

const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

function Section({ n, title, sub, children }: { n: number; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section id={`step-${n}`} className="card flex scroll-mt-24 flex-col gap-4 px-4 py-4 lg:px-6 lg:py-5">
      <header className="flex items-start gap-3">
        <span className="num grid h-7 w-7 shrink-0 place-items-center rounded-[8px] bg-ink text-[13px] font-bold text-on-ink">{n}</span>
        <div className="flex flex-col">
          <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">{title}</h2>
          {sub && <p className="text-[13px] text-muted">{sub}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}

function NairaField({ label, value, onChange, error, hint }: { label: string; value: number | null; onChange: (v: number | null) => void; error?: string; hint?: string }) {
  return (
    <Labelled label={label} error={error} hint={hint}>
      {(a) => (
        <span className="relative block">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[15px] font-semibold text-muted">₦</span>
          <input
            {...a}
            inputMode="numeric"
            className="input num pl-8"
            value={value == null ? "" : value.toLocaleString("en-NG")}
            onChange={(e) => onChange(parseNaira(e.target.value))}
            placeholder="0"
            autoComplete="off"
          />
        </span>
      )}
    </Labelled>
  );
}

/* ---------- 1. Photos ---------- */

function Photos({
  tiles,
  setTiles,
  slug,
  error,
  builtInImage,
}: {
  tiles: Tile[];
  setTiles: (f: (t: Tile[]) => Tile[]) => void;
  slug?: string;
  error?: string;
  builtInImage?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const seq = useRef(0);
  const room = MAX_PHOTOS - tiles.length;

  const add = (files: File[]) => {
    const take = files.filter((f) => f.type.startsWith("image/")).slice(0, Math.max(0, room));
    for (const file of take) {
      const id = `u${++seq.current}`;
      const preview = URL.createObjectURL(file);
      setTiles((t) => [...t, { id, preview }]);
      void upload(file).then(
        (r) => setTiles((t) => t.map((x) => ("id" in x && x.id === id ? { key: r.key, url: r.url } : x))),
        (e: Error) => setTiles((t) => t.map((x) => ("id" in x && x.id === id ? { ...x, error: e.message } : x))),
      );
    }
  };
  const upload = async (file: File) => {
    let blob: Blob;
    try {
      blob = await shrinkPhoto(file);
    } catch {
      throw new Error("Not a photo this browser can read.");
    }
    const form = new FormData();
    if (slug) form.set("slug", slug);
    form.set("photo", blob, `photo.${blob.type.split("/")[1] ?? "jpg"}`);
    const res = await fetch("/api/console/photo", { method: "POST", body: form }).catch(() => null);
    const r = (await res?.json().catch(() => null)) as { ok: boolean; key: string; url: string; error?: string } | null;
    if (!r?.ok) throw new Error(r?.error ?? "Didn't upload. Remove it and try again.");
    return r;
  };
  const moveTo = (from: number, to: number) =>
    setTiles((t) => {
      if (to < 0 || to >= t.length || from === to) return t;
      const next = [...t];
      const [x] = next.splice(from, 1);
      next.splice(to, 0, x);
      return next;
    });

  return (
    <section id="step-1" className="card flex scroll-mt-24 flex-col gap-4 px-4 py-4 lg:px-6 lg:py-5" data-error={!!error}>
      <header className="flex items-start gap-3">
        <span className="num grid h-7 w-7 shrink-0 place-items-center rounded-[8px] bg-ink text-[13px] font-bold text-on-ink">1</span>
        <div className="flex flex-col">
          <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">Photos of every side</h2>
          <p className="text-[13px] text-muted">
            Shoppers drag across the photo to turn the device round, in this order. Shoot on a white or plain background with the whole device in the
            frame: the shop never crops a photo, and a white background blends into the page.
          </p>
        </div>
      </header>

      <ol className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 xl:grid-cols-6">
        {tiles.map((t, k) => {
          const src = "key" in t ? t.url : t.preview;
          const busy = "id" in t && !t.error;
          const failed = "id" in t ? t.error : undefined;
          return (
            <li
              key={"key" in t ? t.key : t.id}
              draggable={!busy}
              onDragStart={() => setDragFrom(k)}
              onDragOver={(e) => dragFrom != null && e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (dragFrom != null) moveTo(dragFrom, k);
                setDragFrom(null);
              }}
              onDragEnd={() => setDragFrom(null)}
              className={`group flex flex-col gap-1.5 ${dragFrom === k ? "opacity-40" : ""}`}
            >
              <div className={`relative isolate aspect-square overflow-hidden rounded-[10px] bg-plate ring-1 ${failed ? "ring-danger" : k === 0 ? "ring-2 ring-ink" : "ring-line"} ${busy ? "" : "cursor-grab active:cursor-grabbing"}`}>
                {"key" in t ? (
                  <Image src={src} alt="" fill sizes="160px" className="object-contain p-2 mix-blend-multiply" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- a local blob: preview while it uploads
                  <img src={src} alt="" className="h-full w-full object-contain p-2" />
                )}
                {busy && (
                  <span className="absolute inset-0 grid place-items-center bg-surface/60">
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-ink/20 border-t-ink" />
                  </span>
                )}
                {k === 0 && <span className="tag absolute left-1.5 top-1.5 bg-ink text-on-ink">Cover</span>}
                <button
                  type="button"
                  aria-label={`Remove photo ${k + 1}`}
                  onClick={() => setTiles((x) => x.filter((_, i) => i !== k))}
                  className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-[8px] bg-surface/90 text-ink ring-1 ring-line hover:bg-surface"
                >
                  <Icon name="x" size={14} />
                </button>
              </div>
              <div className="flex items-center justify-between gap-1">
                <span className={`truncate text-xs font-semibold ${failed ? "text-danger" : "text-ink-2"}`} title={failed}>
                  {failed ?? ANGLES[k] ?? `Photo ${k + 1}`}
                </span>
                <span className="flex shrink-0">
                  <button type="button" aria-label={`Move photo ${k + 1} earlier`} disabled={k === 0} onClick={() => moveTo(k, k - 1)} className="grid h-8 w-7 place-items-center rounded-[6px] text-muted hover:text-ink disabled:opacity-30">
                    <Icon name="left" size={14} />
                  </button>
                  <button type="button" aria-label={`Move photo ${k + 1} later`} disabled={k === tiles.length - 1} onClick={() => moveTo(k, k + 1)} className="grid h-8 w-7 place-items-center rounded-[6px] text-muted hover:text-ink disabled:opacity-30">
                    <Icon name="right" size={14} />
                  </button>
                </span>
              </div>
            </li>
          );
        })}
        {room > 0 && (
          <li className={tiles.length ? "" : "col-span-full"}>
            <button
              type="button"
              onClick={() => input.current?.click()}
              onDragOver={(e) => {
                if (dragFrom != null) return;
                e.preventDefault();
                setOver(true);
              }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => {
                if (dragFrom != null) return;
                e.preventDefault();
                setOver(false);
                add([...e.dataTransfer.files]);
              }}
              className={`flex w-full flex-col items-center justify-center gap-1.5 rounded-[10px] border-[1.5px] border-dashed px-3 text-center transition-colors duration-150 ${over ? "border-ink bg-plate" : "border-black/20 hover:border-ink hover:bg-soft"} ${tiles.length ? "aspect-square" : "min-h-44 py-8"}`}
            >
              {!tiles.length && builtInImage ? (
                <span className="relative mb-1 h-16 w-16">
                  <Image src={builtInImage} alt="" fill sizes="64px" className="object-contain opacity-60" />
                </span>
              ) : (
                <Icon name="camera" size={tiles.length ? 20 : 26} />
              )}
              <span className="text-[13px] font-bold">{tiles.length ? `Add ${ANGLES[tiles.length]?.toLowerCase() ?? "more"}` : "Add photos"}</span>
              {!tiles.length && (
                <span className="max-w-[340px] text-[13px] text-muted">
                  {builtInImage ? "It shows the built-in photo until you add your own. " : ""}Pick several at once or drop them here: front, back, then each side.
                </span>
              )}
            </button>
          </li>
        )}
      </ol>
      <input
        ref={input}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          add([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      {error ? (
        <p className="text-[13px] font-medium text-danger">{error}</p>
      ) : tiles.length > 1 ? (
        <p className="text-[13px] text-muted">Drag a photo, or use the arrows under it, to change the order. The first is the cover.</p>
      ) : null}
    </section>
  );
}

/* ---------- 4. Colours and storage ---------- */

function Colours({ colors, setColors, error }: { colors: ProductDraft["colors"]; setColors: (c: ProductDraft["colors"]) => void; error?: string }) {
  const unused = COLOR_PICKS.filter((p) => !colors.some((c) => c.name.toLowerCase() === p.name.toLowerCase()));
  const update = (k: number, v: Partial<ProductDraft["colors"][number]>) => setColors(colors.map((c, i) => (i === k ? { ...c, ...v } : c)));
  return (
    <fieldset className="flex flex-col gap-2" data-error={!!error}>
      <legend className="mb-2 text-[13px] font-bold text-ink-2">Colours</legend>
      {colors.length > 0 && (
        <ul className="flex flex-col gap-2">
          {colors.map((c, k) => (
            <li key={k} className="flex items-center gap-2">
              <label className="relative grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-[10px] border border-line bg-surface" title="Pick the swatch">
                <span className="h-7 w-7 rounded-full border border-black/10" style={{ background: c.hex }} />
                <input type="color" value={c.hex} onChange={(e) => update(k, { hex: e.target.value })} aria-label={`Swatch for ${c.name || `colour ${k + 1}`}`} className="absolute inset-0 cursor-pointer opacity-0" />
              </label>
              <input className="input min-w-0 flex-1" value={c.name} onChange={(e) => update(k, { name: e.target.value })} placeholder="Colour name, like Midnight" aria-label={`Colour ${k + 1} name`} aria-invalid={!!error && !c.name.trim()} />
              <button type="button" aria-label={`Remove ${c.name || `colour ${k + 1}`}`} onClick={() => setColors(colors.filter((_, i) => i !== k))} className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] text-muted hover:bg-plate hover:text-ink">
                <Icon name="trash" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-1.5">
        {unused.slice(0, 6).map((p) => (
          <button key={p.name} type="button" onClick={() => setColors([...colors, { ...p }])} className="chip min-h-9 py-1 text-[13px]">
            <span aria-hidden className="h-3.5 w-3.5 rounded-full border border-ink/15" style={{ background: p.hex }} />
            {p.name}
          </button>
        ))}
        <button type="button" onClick={() => setColors([...colors, { name: "", hex: "#8a8d93" }])} className="chip min-h-9 py-1 text-[13px] font-bold">
          <Icon name="plus" size={14} strokeWidth={2} />
          Other colour
        </button>
      </div>
      {error && <p className="text-[13px] font-medium text-danger">{error}</p>}
    </fieldset>
  );
}

function Storages({ storages, setStorages, error, base }: { storages: ProductDraft["storages"]; setStorages: (s: ProductDraft["storages"]) => void; error?: string; base: number | null }) {
  const ids = storages.map((s) => normalizeStorage(s.id));
  const unused = STORAGE_PICKS.filter((s) => !ids.includes(s));
  const update = (k: number, v: Partial<ProductDraft["storages"][number]>) => setStorages(storages.map((s, i) => (i === k ? { ...s, ...v } : s)));
  const addSize = (id: string) => {
    // The first empty row takes it; otherwise it is a new, bigger size.
    const empty = storages.findIndex((s) => !s.id.trim());
    if (empty >= 0) return update(empty, { id });
    setStorages([...storages, { id, delta: null }]);
  };
  return (
    <fieldset className="flex flex-col gap-2" data-error={!!error}>
      <legend className="mb-2 text-[13px] font-bold text-ink-2">Storage sizes, smallest first</legend>
      <ul className="flex flex-col gap-2">
        {storages.map((s, k) => (
          <li key={k} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_44px] items-center gap-2">
            <input className="input" value={s.id} onChange={(e) => update(k, { id: e.target.value })} onBlur={(e) => update(k, { id: normalizeStorage(e.target.value) })} placeholder="128GB" aria-label={`Size ${k + 1}`} aria-invalid={!!error && !s.id.trim()} />
            {k === 0 ? (
              <span className="px-1 text-[13px] text-muted">Included in the price{base ? ` · ${naira(base)}` : ""}</span>
            ) : (
              <span className="relative block">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-muted">+ ₦</span>
                <input
                  inputMode="numeric"
                  className="input num pl-11"
                  value={s.delta == null ? "" : s.delta.toLocaleString("en-NG")}
                  onChange={(e) => update(k, { delta: parseNaira(e.target.value) })}
                  placeholder="0"
                  aria-label={`What ${s.id || `size ${k + 1}`} adds to the price`}
                />
              </span>
            )}
            {storages.length > 1 ? (
              <button type="button" aria-label={`Remove ${s.id || `size ${k + 1}`}`} onClick={() => setStorages(storages.filter((_, i) => i !== k))} className="grid h-11 w-11 place-items-center rounded-[10px] text-muted hover:bg-plate hover:text-ink">
                <Icon name="trash" size={16} />
              </button>
            ) : (
              <span />
            )}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-1.5">
        {unused.map((id) => (
          <button key={id} type="button" onClick={() => addSize(id)} className="chip min-h-9 py-1 text-[13px]">
            <Icon name="plus" size={14} strokeWidth={2} />
            {id}
          </button>
        ))}
      </div>
      {error && <p className="text-[13px] font-medium text-danger">{error}</p>}
    </fieldset>
  );
}

/* ---------- 5. Specs ---------- */

function Specs({ specs, setSpecs, error }: { specs: [string, string][]; setSpecs: (s: [string, string][]) => void; error?: string }) {
  const update = (k: number, i: 0 | 1, v: string) => setSpecs(specs.map((s, j) => (j === k ? ((i === 0 ? [v, s[1]] : [s[0], v]) as [string, string]) : s)));
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-[13px] font-bold text-ink-2">Specifications</legend>
      <ul className="flex flex-col gap-2">
        {specs.map(([k, v], j) => (
          <li key={j} className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)_44px] items-center gap-2">
            <input className="input font-semibold" value={k} onChange={(e) => update(j, 0, e.target.value)} placeholder="Display" aria-label={`Spec ${j + 1} name`} />
            <input className="input" value={v} onChange={(e) => update(j, 1, e.target.value)} placeholder={specHint[k] ?? "Value"} aria-label={`${k || `Spec ${j + 1}`} value`} />
            <button type="button" aria-label={`Remove ${k || `spec ${j + 1}`}`} onClick={() => setSpecs(specs.filter((_, i) => i !== j))} className="grid h-11 w-11 place-items-center rounded-[10px] text-muted hover:bg-plate hover:text-ink">
              <Icon name="trash" size={16} />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setSpecs([...specs, ["", ""]])} className="chip min-h-9 self-start py-1 text-[13px] font-bold">
        <Icon name="plus" size={14} strokeWidth={2} />
        Add a line
      </button>
      {error ? <p className="text-[13px] font-medium text-danger">{error}</p> : <p className="text-[13px] text-muted">Empty lines are left out.</p>}
    </fieldset>
  );
}

const specHint: Record<string, string> = {
  Display: '6.6" AMOLED, 120Hz',
  Chip: "Exynos 1480",
  Memory: "8GB RAM · 256GB",
  Cameras: "50MP main, 12MP ultra wide",
  Battery: "5000mAh · 25W charging",
  Ports: "2× USB-C, HDMI",
  Weight: "213 g",
};
