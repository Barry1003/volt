"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { useRef, useState, useTransition } from "react";
import { saveHeroSlides } from "@/app/console/settings-actions";
import { PhotoStudioView } from "@/components/PhotoStudioView";
import { Icon } from "@/components/icons";
import { photosOf, type Product } from "@/lib/data";
import { DEFAULT_HERO, FEATURE_OPTIONS, MODEL_SLUGS, suggestedHero, type HeroErrors, type HeroFeature, type HeroSelection } from "@/lib/hero-config";
import { shrinkPhoto } from "@/lib/shrink-photo";

const unique = (values: string[]) => [...new Set(values)];
const HeroDeviceView = dynamic(() => import("@/components/3d/HeroDeviceView").then((m) => m.HeroDeviceView), { ssr: false });

export function HeroEditor({ products, initial }: { products: Product[]; initial: HeroSelection[] }) {
  const [slides, setSlides] = useState<HeroSelection[]>(initial);
  const [selected, setSelected] = useState(0);
  const [pinning, setPinning] = useState<number | null>(null);
  const [errors, setErrors] = useState<HeroErrors>({});
  const [status, setStatus] = useState("");
  const [uploading, setUploading] = useState(false);
  const [pending, start] = useTransition();
  const uploadRef = useRef<HTMLInputElement>(null);
  const current = slides[selected];
  const product = products.find((p) => p.slug === current?.slug);
  const used = new Set(slides.map((s) => s.slug));
  const available = products.find((p) => !used.has(p.slug));
  const images = current && product ? unique([
    ...photosOf(product),
    ...DEFAULT_HERO.filter((h) => h.slug === product.slug).map((h) => h.image),
    current.image,
  ]) : [];

  const update = (change: Partial<HeroSelection>) => {
    setSlides((list) => list.map((s, i) => i === selected ? { ...s, ...change } : s));
    setStatus("");
  };
  const updateFeature = (index: number, change: Partial<HeroFeature>) => {
    if (!current) return;
    update({ features: current.features.map((f, i) => i === index ? { ...f, ...change } : f) });
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= slides.length) return;
    setSlides((list) => { const next = [...list]; const [row] = next.splice(from, 1); next.splice(to, 0, row); return next; });
    setSelected(to);
    setPinning(null);
    setStatus("");
  };
  const upload = async (file: File) => {
    if (!product) return;
    const targetSlug = product.slug;
    setUploading(true);
    setStatus("");
    try {
      const blob = await shrinkPhoto(file);
      const form = new FormData();
      form.set("slug", `hero-${targetSlug}`);
      form.set("photo", blob, `hero.${blob.type.split("/")[1] ?? "jpg"}`);
      const response = await fetch("/api/console/photo", { method: "POST", body: form });
      const result = await response.json() as { ok: boolean; url?: string; error?: string };
      if (!result.ok || !result.url) throw new Error(result.error ?? "The image could not be uploaded.");
      setSlides((list) => list.map((slide) => slide.slug === targetSlug ? { ...slide, image: result.url!, presentation: "studio" } : slide));
      setStatus("Image uploaded. Place the pins, then save the hero.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The image could not be uploaded.");
    } finally {
      setUploading(false);
      if (uploadRef.current) uploadRef.current.value = "";
    }
  };
  const save = () => {
    setStatus("");
    start(async () => {
      const result = await saveHeroSlides(slides).catch(() => ({ ok: false as const, errors: { form: "Could not save. Check your connection and try again." } }));
      if (!result.ok) { setErrors(result.errors); setStatus(result.errors.form ?? "Check the fields marked below."); return; }
      setErrors({});
      setStatus("Saved. The homepage now uses these slides.");
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <section className="card p-4 lg:p-5">
        <h2 className="text-lg font-semibold">Homepage hero</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">Choose up to five products. Their current name, price and availability come from the catalogue. Give each slide an image and place its feature pins on that exact view.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {slides.map((slide, index) => (
            <button key={`${slide.slug}-${index}`} type="button" onClick={() => { setSelected(index); setPinning(null); }} className={`min-h-10 rounded-lg border px-3 text-sm font-semibold ${index === selected ? "border-ink bg-ink text-on-ink" : "border-line bg-surface hover:border-ink/40"}`}>
              {index + 1}. {products.find((p) => p.slug === slide.slug)?.name ?? slide.slug}
            </button>
          ))}
          <button type="button" disabled={!available || slides.length >= 5} onClick={() => { if (!available) return; setSlides((list) => [...list, suggestedHero(available)]); setSelected(slides.length); setPinning(null); setStatus(""); }} className="min-h-10 rounded-lg border border-dashed border-line px-3 text-sm font-semibold disabled:opacity-40">
            + Add product
          </button>
        </div>
      </section>

      {current && product && (
        <section className="card grid gap-6 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:p-5">
          <div className="flex min-w-0 flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Slide {selected + 1}</h2>
              <div className="flex gap-1">
                <button type="button" disabled={selected === 0} onClick={() => move(selected, selected - 1)} aria-label="Move slide earlier" className="grid h-9 w-9 place-items-center rounded-lg border border-line disabled:opacity-30"><Icon name="left" size={15} /></button>
                <button type="button" disabled={selected === slides.length - 1} onClick={() => move(selected, selected + 1)} aria-label="Move slide later" className="grid h-9 w-9 place-items-center rounded-lg border border-line disabled:opacity-30"><Icon name="right" size={15} /></button>
                <button type="button" disabled={slides.length === 1} onClick={() => { setSlides((list) => list.filter((_, i) => i !== selected)); setSelected(Math.max(0, selected - 1)); setPinning(null); setStatus(""); }} className="h-9 rounded-lg border border-line px-3 text-xs font-semibold disabled:opacity-30">Remove</button>
              </div>
            </div>

            <label className="flex flex-col gap-1 text-sm font-semibold">Product
              <select value={current.slug} onChange={(event) => { const next = products.find((p) => p.slug === event.target.value); if (next) update(suggestedHero(next)); setPinning(null); }} className="input">
                {products.map((p) => <option key={p.slug} value={p.slug} disabled={p.slug !== current.slug && used.has(p.slug)}>{p.brand} · {p.name}</option>)}
              </select>
            </label>
            {errors[`slide${selected}.slug`] && <p className="text-xs text-danger">{errors[`slide${selected}.slug`]}</p>}
            <p className="text-xs text-muted">Price and stock stay linked to this product. {product.kind === "phone" ? "Phone" : "PC"} feature ideas are filled from its spec sheet.</p>

            <label className="flex flex-col gap-1 text-sm font-semibold">Short subtitle
              <input className="input" value={current.subtitle} maxLength={100} onChange={(event) => update({ subtitle: event.target.value })} placeholder="A short reason to explore this device" />
            </label>

            <fieldset className="flex flex-col gap-2">
              <legend className="text-sm font-semibold">Presentation</legend>
              <label className="flex items-start gap-2 text-sm"><input type="radio" checked={current.presentation === "studio"} onChange={() => update({ presentation: "studio" })} /> <span><b>Photo studio</b><br /><span className="text-xs text-muted">Uses the exact image, with depth and a soft shadow. Best for accurate product appearance.</span></span></label>
              {MODEL_SLUGS.has(product.slug) && current.image === DEFAULT_HERO.find((h) => h.slug === product.slug)?.image && <label className="flex items-start gap-2 text-sm"><input type="radio" checked={current.presentation === "model"} onChange={() => update({ presentation: "model" })} /> <span><b>Illustrated 3D</b><br /><span className="text-xs text-muted">A stylized model for this product; fine details may differ from the real device.</span></span></label>}
              {errors[`slide${selected}.presentation`] && <p className="text-xs text-danger">{errors[`slide${selected}.presentation`]}</p>}
            </fieldset>

            <div>
              <h3 className="text-sm font-semibold">Hero image</h3>
              <p className="mt-0.5 text-xs text-muted">Choose a product photo or upload a clean front and back image. The whole image stays visible.</p>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {images.map((src, index) => <button key={src} type="button" onClick={() => update({ image: src, presentation: "studio" })} aria-label={`Use image ${index + 1}`} aria-pressed={current.image === src} className={`relative aspect-square overflow-hidden rounded-lg border-2 bg-white ${current.image === src ? "border-ink" : "border-line"}`}><Image src={src} alt="" fill sizes="100px" className="object-contain p-1" /></button>)}
              </div>
              <input ref={uploadRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file); }} className="mt-3 block w-full text-xs" aria-label="Upload hero image" />
              {uploading && <p className="mt-1 text-xs text-muted">Uploading image…</p>}
              {errors[`slide${selected}.image`] && <p className="mt-1 text-xs text-danger">{errors[`slide${selected}.image`]}</p>}
            </div>

            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold">Features and labels</h3>
              {current.features.map((feature, index) => <div key={index} className="rounded-lg border border-line p-3">
                <div className="flex gap-2">
                  <select aria-label={`Feature ${index + 1} name`} value={feature.label} onChange={(event) => updateFeature(index, { label: event.target.value })} className="input min-w-0 flex-1">
                    {unique([feature.label, ...FEATURE_OPTIONS[product.kind]]).map((key) => <option key={key} value={key}>{key}</option>)}
                  </select>
                  <button type="button" onClick={() => { update({ features: current.features.filter((_, i) => i !== index) }); setPinning(null); }} disabled={current.features.length === 1} className="rounded-lg border border-line px-2 text-xs disabled:opacity-30">Remove</button>
                </div>
                <input aria-label={`${feature.label} detail`} value={feature.value} onChange={(event) => updateFeature(index, { value: event.target.value })} maxLength={65} placeholder="The specific feature or spec" className="input mt-2 w-full" />
                <button type="button" onClick={() => setPinning(pinning === index ? null : index)} className={`mt-2 rounded-md px-2 py-1 text-xs font-semibold ${pinning === index ? "bg-ink text-on-ink" : "border border-line"}`}>{pinning === index ? "Click preview to place pin" : "Move pin on preview"}</button>
                {(errors[`slide${selected}.feature${index}`] || errors[`slide${selected}.point${index}`]) && <p className="mt-1 text-xs text-danger">{errors[`slide${selected}.feature${index}`] ?? errors[`slide${selected}.point${index}`]}</p>}
              </div>)}
              {current.features.length < 4 && <button type="button" onClick={() => update({ features: [...current.features, { label: FEATURE_OPTIONS[product.kind].find((key) => !current.features.some((f) => f.label === key)) ?? "Feature", value: "", point: { x: .5, y: .5 } }] })} className="w-fit rounded-lg border border-dashed border-line px-3 py-2 text-xs font-semibold">+ Add feature</button>}
            </div>
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-semibold">Pin preview</h3>
            <p className="mt-1 text-xs text-muted">Select “Move pin” beside a feature, then click the matching part of the view shown here. The display pin should land on the screen and the camera pin on a lens.</p>
            <div className="mt-3 w-full overflow-hidden rounded-xl border border-line bg-white p-3">
              <button
                type="button"
                disabled={pinning == null}
                aria-label={pinning == null ? "Product feature pin preview" : `Place ${current.features[pinning].label} pin`}
                className={`relative mx-auto w-full max-w-[560px] ${pinning == null ? "" : "cursor-crosshair"}`}
                style={{ aspectRatio: `${product.kind === "laptop" ? 560 : 440} / 430` }}
                onClick={(event) => {
                  if (pinning == null) return;
                  const box = event.currentTarget.getBoundingClientRect();
                  const x = Math.max(.03, Math.min(.97, (event.clientX - box.left) / box.width));
                  const y = Math.max(.03, Math.min(.97, (event.clientY - box.top) / box.height));
                  updateFeature(pinning, { point: { x, y } });
                  setPinning(null);
                }}
              >
                {current.presentation === "model" ? <HeroDeviceView slug={current.slug} image={current.image} name={product.name} className="h-full w-full" /> : <PhotoStudioView image={current.image} name={product.name} />}
                {current.features.map((feature, index) => <span key={index} aria-hidden="true" className={`pointer-events-none absolute grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white text-[11px] font-bold text-white shadow-lg ${index === pinning ? "bg-rose-600" : "bg-ink"}`} style={{ left: `${feature.point.x * 100}%`, top: `${feature.point.y * 100}%` }}>{index + 1}</span>)}
              </button>
            </div>
            <ol className="mt-3 flex flex-wrap gap-2 text-xs text-muted">{current.features.map((feature, index) => <li key={index}>{index + 1}. {feature.label}</li>)}</ol>
          </div>
        </section>
      )}

      <div className="sticky bottom-0 z-10 flex items-center gap-4 rounded-xl border border-line bg-surface/95 p-3 backdrop-blur-sm">
        <button type="button" onClick={save} disabled={pending || uploading} className="btn btn-primary min-h-11 px-5 text-sm disabled:opacity-50">{pending ? "Saving…" : "Save homepage hero"}</button>
        <p role="status" className={`text-sm ${Object.keys(errors).length ? "text-danger" : "text-muted"}`}>{status}</p>
      </div>
    </div>
  );
}
