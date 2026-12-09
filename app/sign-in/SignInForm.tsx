"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Logo, MobileBar } from "@/components/chrome";
import { Icon } from "@/components/icons";
import { CODE_LENGTH, RESEND_AFTER_S, safeNext, sendCode, updateName, verifyCode } from "@/lib/auth";
import { isNigerianPhone, localPhone, toE164 } from "@/lib/validate";

type Step = "phone" | "code" | "name";

/** demoCode: shown as a hint while texts aren't switched on. enabled: false when the site has no database yet. */
export function SignInForm(props: { demoCode?: string; enabled: boolean }) {
  return (
    <Suspense fallback={<main className="min-h-screen" />}>
      <SignIn {...props} />
    </Suspense>
  );
}

function SignIn({ demoCode, enabled }: { demoCode?: string; enabled: boolean }) {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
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

  const heading = step === "phone" ? "Sign in or create an account" : step === "code" ? "Enter the code we texted you" : "What should we call you?";
  const sub =
    step === "phone"
      ? "We’ll text you a 6-digit code. No password to remember."
      : step === "code"
        ? `Sent to ${localPhone(toE164(phone))}.`
        : "This goes on your orders and repair tickets.";

  return (
    <>
      <MobileBar />
      <main className="flex min-h-[calc(100vh-68px)] flex-col items-center px-4 pb-16 pt-6 md:min-h-screen md:justify-center md:pt-0">
        <div className="mb-10 hidden md:block">
          <Logo />
        </div>
        <form onSubmit={submit} noValidate className="card flex w-full max-w-[420px] flex-col gap-5 px-5 py-6 md:px-8 md:py-8">
          {/* keyed by step so each step arrives with the same short rise */}
          <div key={step} className="animate-fade-up flex flex-col gap-1.5">
            <h1 className="font-display text-[26px] font-bold leading-tight tracking-[-0.02em]">{heading}</h1>
            <p className="text-[15px] font-medium text-ink-2">{sub}</p>
          </div>

          {!enabled && (
            <p className="rounded-[10px] border border-line px-3.5 py-3 text-[13px] font-medium text-ink-2">
              Accounts aren’t switched on yet. You can still shop, check out and book repairs without one.
            </p>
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
                autoFocus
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
        </form>

        <p className="mt-6 flex max-w-[420px] items-start gap-2 text-center text-[13px] font-medium text-muted">
          <Icon name="lock" size={14} className="mt-0.5 shrink-0" />
          Signing in keeps your orders, saved items and repair tickets on every device.
        </p>
        <Link href="/" className="mt-3 min-h-11 text-[13px] font-semibold text-ink-2">
          Keep shopping without an account
        </Link>
      </main>
    </>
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
