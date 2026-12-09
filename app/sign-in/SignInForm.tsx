"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { CODE_LENGTH, RESEND_AFTER_S, safeNext, sendCode, signInWithGoogle, updateName, verifyCode } from "@/lib/auth";
import { isNigerianPhone, localPhone, toE164 } from "@/lib/validate";

type Step = "phone" | "code" | "name";

type Props = { demoCode?: string; enabled: boolean; google: boolean };

/**
 * demoCode: shown as a hint while texts aren't switched on. enabled: false when the site has no database yet.
 * google: whether "Continue with Google" is offered (both Google keys set).
 */
export function SignInForm(props: Props) {
  return (
    <Suspense fallback={<main className="min-h-screen" />}>
      <SignIn {...props} />
    </Suspense>
  );
}

function SignIn({ demoCode, enabled, google }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState(params.get("error") === "google" ? "Google sign-in didn’t finish. Try again, or use your phone number." : "");
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  // Count down to "Send a new code".
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const requestCode = async () => {
    setError("");
    if (!isNigerianPhone(phone)) {
      setError("Enter an 11-digit phone number, like 0803 412 5590.");
      return;
    }
    setBusy(true);
    const r = await sendCode(phone);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setCode("");
    setStep("code");
    setResendIn(RESEND_AFTER_S);
    requestAnimationFrame(() => codeRef.current?.focus());
  };

  const confirm = async (value = code) => {
    setError("");
    if (value.length !== CODE_LENGTH) {
      setError(`Enter the ${CODE_LENGTH}-digit code from the text.`);
      return;
    }
    setBusy(true);
    const r = await verifyCode(phone, value);
    setBusy(false);
    if (!r.ok) {
      setError(r.error);
      codeRef.current?.select();
      return;
    }
    if (r.isNew) setStep("name");
    else router.replace(next);
  };

  const saveName = async () => {
    if (!name.trim()) return setError("Enter the name we should put on your orders.");
    setBusy(true);
    const r = await updateName(name);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    router.replace(next);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (step === "phone") requestCode();
    else if (step === "code") confirm();
    else saveName();
  };

  const withGoogle = async () => {
    setGoogleError("");
    setGoogleBusy(true);
    const r = await signInWithGoogle(next);
    // On success the browser is already on its way to Google.
    if (!r.ok) {
      setGoogleBusy(false);
      setGoogleError(r.error);
    }
  };

  const heading = step === "phone" ? "Sign in" : step === "code" ? "Enter the code we texted you" : "What should we call you?";
  const sub =
    step === "phone"
      ? "New here? The same steps make your account. No password to remember."
      : step === "code"
        ? `Sent to ${localPhone(toE164(phone))}.`
        : "This goes on your orders and repair tickets.";

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-surface md:flex-row">
      {/* brand panel: the products and the lab promise. A compact header on phones so the form stays in view */}
      <section className="relative flex shrink-0 flex-col overflow-hidden bg-ink text-white md:sticky md:top-0 md:h-screen md:w-1/2 md:justify-between md:px-14 md:py-12">
        <div className="flex items-center justify-between px-5 pt-5 md:p-0">
          <Link href="/" className="flex items-center gap-2.5" aria-label="volt. home">
            <span className="grid h-[34px] w-[34px] place-items-center rounded-[10px] bg-action text-on-action">
              <Icon name="bolt" size={18} />
            </span>
            <span className="font-display text-[22px] font-bold tracking-[-0.03em]">volt.</span>
          </Link>
          <Link href="/" className="flex min-h-11 items-center gap-1 text-sm font-semibold text-white/70 transition-colors duration-150 hover:text-white md:hidden">
            Keep shopping <Icon name="right" size={14} strokeWidth={2} />
          </Link>
        </div>
        <div className="flex items-end gap-4 px-5 pb-6 pt-4 md:contents">
          <div className="relative order-2 h-[112px] w-[96px] shrink-0 md:order-none md:mx-auto md:h-[min(46vh,440px)] md:w-full md:max-w-[440px]">
            <Image src="/products/iphone-15-pro-max-hero.webp" alt="" fill priority sizes="(min-width: 768px) 440px, 96px" className="object-contain" />
          </div>
          <div className="flex flex-1 flex-col gap-1.5 md:flex-none md:gap-2">
            <p className="font-display text-[24px] font-bold leading-[1.05] tracking-[-0.03em] md:text-[44px]">
              Every phone checked <br className="hidden md:block" />
              in our own lab.
            </p>
            <p className="text-[13px] text-white/60 md:text-[15px]">40-point check · 12-month warranty · Lagos same-day</p>
          </div>
        </div>
      </section>

      <main className="flex flex-1 flex-col px-5 pb-10 pt-8 md:px-12 md:py-8 lg:px-16">
        <div className="hidden justify-end md:flex">
          <Link href="/" className="flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink-2 hover:text-ink">
            Keep shopping <Icon name="right" size={14} strokeWidth={2} />
          </Link>
        </div>

        <form onSubmit={submit} noValidate className="mx-auto flex w-full max-w-[380px] flex-1 flex-col gap-6 md:justify-center">
          {/* keyed by step so each step arrives with the same short rise */}
          <div key={step} className="animate-fade-up flex flex-col gap-1.5">
            <h1 className="font-display text-[30px] font-bold leading-[1.1] tracking-[-0.03em]">{heading}</h1>
            <p className="text-[15px] text-ink-2">{sub}</p>
          </div>

            {!enabled && (
              <p className="rounded-[10px] border border-line px-3.5 py-3 text-[13px] font-medium text-ink-2">
                Accounts aren’t switched on yet. You can still shop, check out and book repairs without one.
              </p>
            )}

            {step === "phone" && google && (
              <div className="flex flex-col gap-4">
                <button
                  type="button"
                  onClick={withGoogle}
                  disabled={googleBusy || busy}
                  className="btn btn-outline w-full gap-3 py-3.5 text-[15px] disabled:opacity-60"
                >
                  <GoogleMark />
                  {googleBusy ? "Opening Google…" : "Continue with Google"}
                </button>
                {googleError && (
                  <p role="alert" className="text-[13px] font-medium text-danger">
                    {googleError}
                  </p>
                )}
                <p className="flex items-center gap-3 text-[13px] font-semibold text-muted" aria-hidden>
                  <span className="h-px flex-1 bg-line" />
                  or
                  <span className="h-px flex-1 bg-line" />
                </p>
              </div>
            )}

            {step === "phone" && (
              <Field label="Phone number" error={error}>
                <input
                  id="f-phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  placeholder="0803 412 5590"
                  className="input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  aria-invalid={!!error}
                  aria-describedby={error ? "f-err" : undefined}
                  autoFocus={!google}
                />
              </Field>
            )}

            {step === "code" && (
              <Field label="6-digit code" error={error} htmlFor="f-code">
                <input
                  ref={codeRef}
                  id="f-code"
                  name="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="\d*"
                  maxLength={CODE_LENGTH}
                  placeholder="••••••"
                  className="input text-center font-mono text-[22px] tracking-[0.5em]"
                  value={code}
                  onChange={(e) => {
                    const v = e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH);
                    setCode(v);
                    if (v.length === CODE_LENGTH) confirm(v);
                  }}
                  aria-invalid={!!error}
                  aria-describedby={error ? "f-err" : demoCode ? "f-demo" : undefined}
                />
                {demoCode && (
                  <p id="f-demo" className="text-[13px] font-medium text-muted">
                    Texts aren’t switched on yet. Use {demoCode} for now.
                  </p>
                )}
              </Field>
            )}

            {step === "name" && (
              <Field label="Full name" error={error} htmlFor="f-name">
                <input
                  id="f-name"
                  name="name"
                  autoComplete="name"
                  placeholder="Adaeze Okafor"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-invalid={!!error}
                  aria-describedby={error ? "f-err" : undefined}
                  autoFocus
                />
              </Field>
            )}

            <div className="flex flex-col gap-2">
              <button type="submit" disabled={busy || !enabled} className="btn btn-primary w-full py-4 text-base disabled:opacity-70">
                {busy ? "One moment…" : step === "phone" ? "Text me a code" : step === "code" ? "Sign in" : "Save and continue"}
              </button>

              {step === "code" && (
                <div className="flex items-center justify-between text-[13px] font-semibold">
                  <button
                    type="button"
                    className="min-h-11 text-ink-2"
                    onClick={() => {
                      setStep("phone");
                      setError("");
                    }}
                  >
                    Change number
                  </button>
                  <button type="button" className="num min-h-11 disabled:text-muted-2" disabled={resendIn > 0 || busy} onClick={requestCode}>
                    {resendIn > 0 ? `New code in ${resendIn}s` : "Send a new code"}
                  </button>
                </div>
              )}
            </div>
            <p className="flex items-start gap-2 text-[13px] text-muted">
              <Icon name="lock" size={14} className="mt-0.5 shrink-0" />
              We only use your number or Google account to sign you in and to text you about orders.
            </p>
          </form>
      </main>
    </div>
  );
}

/** Google's "G", as Google asks it to appear on sign-in buttons. */
function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function Field({ label, error, htmlFor = "f-phone", children }: { label: string; error?: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-[13px] font-bold">
        {label}
      </label>
      {children}
      {error && (
        <p id="f-err" role="alert" className="text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
