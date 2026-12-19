"use client";

import Link from "next/link";
import { Icon } from "@/components/icons";
import { useContact } from "@/lib/store-info";
import { SOCIALS, whatsappLink } from "@/lib/store";
import { localPhone } from "@/lib/validate";
import { FadeIn } from "./FadeIn";
import { SocialIcon } from "./SocialIcon";

const HOURS = [
  { day: "Monday – Friday", time: "9:00 AM – 6:00 PM" },
  { day: "Saturday", time: "10:00 AM – 5:00 PM" },
  { day: "Sunday", time: "Closed" },
];

export function ContactClient() {
  const c = useContact();
  const socials = SOCIALS.filter((s) => c[s.key]);

  return (
    <main className="flex flex-col">
      {/* Hero */}
      <section className="bg-ink pt-[120px] pb-20 md:pt-[140px] md:pb-28">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8">
          <FadeIn className="max-w-[600px]">
            <span className="text-[12px] font-bold uppercase tracking-[0.15em] text-white/40">Contact</span>
            <h1 className="mt-3 font-display text-[36px] font-bold leading-[1.1] tracking-[-0.03em] text-white md:text-[52px]">
              Walk in, call, or message — we&apos;re here
            </h1>
            <p className="mt-5 text-[16px] leading-relaxed text-white/55 md:text-[18px]">
              Whether you want to pick up an order, drop off a repair, or ask a question before buying — reach out however works best for you.
            </p>
          </FadeIn>
        </div>
      </section>

      {/* Contact cards */}
      <section className="bg-ground py-20 md:py-28">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {/* Visit */}
            <FadeIn>
              <div className="flex flex-col gap-5 rounded-[20px] border border-line bg-surface p-6 md:p-7">
                <span className="grid h-12 w-12 place-items-center rounded-[12px] bg-action/10 text-ink">
                  <Icon name="pin" size={22} />
                </span>
                <div className="flex flex-col gap-2">
                  <h2 className="text-[18px] font-bold">Visit the store</h2>
                  {c.address ? (
                    <p className="text-[15px] font-semibold text-ink-2">{c.address}</p>
                  ) : (
                    <p className="text-[15px] font-semibold text-ink-2">21 Ikorodu Road, Lagos</p>
                  )}
                  <p className="text-[13px] text-muted">Walk-in repairs, pickups, and purchases</p>
                </div>
                <div className="mt-auto flex flex-col gap-1 border-t border-line pt-4">
                  <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-muted-2">Hours</span>
                  {HOURS.map((h) => (
                    <div key={h.day} className="flex justify-between py-1">
                      <span className="text-[13px] font-medium text-muted">{h.day}</span>
                      <span className="text-[13px] font-semibold">{h.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            </FadeIn>

            {/* Call / Chat */}
            <FadeIn delay={80}>
              <div className="flex flex-col gap-5 rounded-[20px] border border-line bg-surface p-6 md:p-7">
                <span className="grid h-12 w-12 place-items-center rounded-[12px] bg-action/10 text-ink">
                  <Icon name="call" size={22} />
                </span>
                <div className="flex flex-col gap-2">
                  <h2 className="text-[18px] font-bold">Call or chat</h2>
                  <p className="text-[13px] text-muted">Get quick answers or check on an order</p>
                </div>
                <div className="mt-auto flex flex-col gap-3">
                  {c.phone && (
                    <a
                      href={`tel:${c.phone}`}
                      className="flex items-center gap-3 rounded-[12px] border border-line px-4 py-3 transition-colors hover:border-black/20"
                    >
                      <Icon name="call" size={18} className="text-muted" />
                      <span className="flex flex-col">
                        <span className="text-[14px] font-semibold">Phone</span>
                        <span className="num text-[13px] text-muted">{localPhone(c.phone)}</span>
                      </span>
                    </a>
                  )}
                  {c.whatsapp && (
                    <a
                      href={whatsappLink(c.whatsapp, "")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 rounded-[12px] border border-line px-4 py-3 transition-colors hover:border-black/20"
                    >
                      <Icon name="chat" size={18} className="text-muted" />
                      <span className="flex flex-col">
                        <span className="text-[14px] font-semibold">WhatsApp</span>
                        <span className="text-[13px] text-muted">Usually replies in minutes</span>
                      </span>
                    </a>
                  )}
                  {c.email && (
                    <a
                      href={`mailto:${c.email}`}
                      className="flex items-center gap-3 rounded-[12px] border border-line px-4 py-3 transition-colors hover:border-black/20"
                    >
                      <Icon name="mail" size={18} className="text-muted" />
                      <span className="flex flex-col">
                        <span className="text-[14px] font-semibold">Email</span>
                        <span className="text-[13px] text-muted break-all">{c.email}</span>
                      </span>
                    </a>
                  )}
                </div>
              </div>
            </FadeIn>

            {/* Social + Online */}
            <FadeIn delay={160}>
              <div className="flex flex-col gap-5 rounded-[20px] border border-line bg-surface p-6 md:p-7">
                <span className="grid h-12 w-12 place-items-center rounded-[12px] bg-action/10 text-ink">
                  <Icon name="globe" size={22} />
                </span>
                <div className="flex flex-col gap-2">
                  <h2 className="text-[18px] font-bold">Online</h2>
                  <p className="text-[13px] text-muted">Shop, book repairs, and track orders</p>
                </div>
                <div className="mt-auto flex flex-col gap-3">
                  <Link
                    href="/shop"
                    className="flex items-center gap-3 rounded-[12px] border border-line px-4 py-3 transition-colors hover:border-black/20"
                  >
                    <Icon name="cart" size={18} className="text-muted" />
                    <span className="flex flex-col">
                      <span className="text-[14px] font-semibold">Shop</span>
                      <span className="text-[13px] text-muted">Browse phones and laptops</span>
                    </span>
                  </Link>
                  <Link
                    href="/repairs"
                    className="flex items-center gap-3 rounded-[12px] border border-line px-4 py-3 transition-colors hover:border-black/20"
                  >
                    <Icon name="wrench" size={18} className="text-muted" />
                    <span className="flex flex-col">
                      <span className="text-[14px] font-semibold">Book a repair</span>
                      <span className="text-[13px] text-muted">Pick a time, we&apos;ll handle the rest</span>
                    </span>
                  </Link>
                  {socials.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {socials.map((s) => (
                        <a
                          key={s.key}
                          href={s.url(c[s.key]!)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-line px-3.5 text-[13px] font-semibold text-ink-2 transition-colors hover:border-black/20"
                        >
                          <SocialIcon name={s.key} size={16} />
                          {s.label}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 bg-surface py-20 md:py-28">
        <div className="mx-auto max-w-[720px] px-5 md:px-8">
          <FadeIn className="text-center">
            <h2 className="font-display text-[28px] font-bold tracking-[-0.03em] md:text-[36px]">
              Common questions
            </h2>
          </FadeIn>

          <div className="mt-10 flex flex-col gap-4">
            {[
              {
                q: "Can I walk in without an appointment?",
                a: "Yes. For purchases and pickups, just come in during store hours. For repairs, booking online gets you a confirmed time slot, but walk-ins are welcome too — it just depends on how busy the lab is.",
              },
              {
                q: "How long do repairs take?",
                a: "Most common repairs (screens, batteries, charging ports) are done within 1–3 hours. Water damage and more complex issues may take 24 hours. We'll give you a time estimate when you drop off.",
              },
              {
                q: "Do you deliver outside Lagos?",
                a: "We ship nationwide. Standard delivery takes 2–4 business days outside Lagos. Same-day delivery is available within Lagos for orders placed before 2pm.",
              },
              {
                q: "What does 'UK used' mean?",
                a: "It means the device was originally sold and used in the UK, then imported. These devices are typically well-maintained and in excellent condition. We test and grade every one before selling.",
              },
            ].map((faq, idx) => (
              <FadeIn key={faq.q} delay={idx * 60}>
                <div className="rounded-[16px] border border-line bg-ground/50 px-5 py-5 md:px-6">
                  <h3 className="text-[15px] font-bold">{faq.q}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-muted">{faq.a}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
