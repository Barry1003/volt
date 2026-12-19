"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { SignInSlides } from "@/components/SignInSlides";
import { CODE_LENGTH, RESEND_AFTER_S, safeNext, sendCode, sendEmailCode, sendEmailVerificationCode, signInWithGoogle, signInWithPassword, signUpWithPassword, updateName, verifyCode, verifyEmailCode, verifyEmailVerificationCode } from "@/lib/auth";
import { isNigerianPhone, localPhone, toE164 } from "@/lib/validate";

type Step = "contact" | "code" | "verify-email" | "name";
type Method = "email" | "phone";
type Mode = "signin" | "signup";
type EmailAccess = "code" | "password";

type Props = { demoCode?: string; emailDemoCode?: string; emailEnabled: boolean; enabled: boolean; google: "neon" | "own" | null; initialMode?: Mode };

/**
 * demoCode: shown as a hint while texts aren't switched on. enabled: false when the site has no database yet.
 * google: how "Continue with Google" works (Neon Auth or our own Google keys), or null to hide it.
 */
export function SignInForm(props: Props) {
  return (
    <Suspense fallback={<main className="min-h-screen" />}>
      <SignIn {...props} />
    </Suspense>
  );
}

function SignIn({ demoCode, emailDemoCode, emailEnabled, enabled, google, initialMode = "signin" }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState(params.get("error") === "google" ? `Google sign-in didn’t finish. Try again, or use email or phone.${params.get("reason") ? ` (${params.get("reason")})` : ""}` : "");
  const [mode, setMode] = useState<Mode>(initialMode);
  const [method, setMethod] = useState<Method>("email");
  const [emailAccess, setEmailAccess] = useState<EmailAccess>("code");
  const [step, setStep] = useState<Step>("contact");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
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
    if (method === "email") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Enter a valid email address.");
      if (mode === "signup" && !name.trim()) return setError("Enter your full name to create an account.");
      if (!emailEnabled) return setError("Email sign-in isn’t ready yet. Please use your phone number or Google.");
    } else {
      if (!isNigerianPhone(phone)) return setError("Enter an 11-digit phone number, like 0803 412 5590.");
    }
    setBusy(true);
    const r = method === "email" ? await sendEmailCode(email) : await sendCode(phone);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setCode("");
    setStep("code");
    setResendIn(RESEND_AFTER_S);
    requestAnimationFrame(() => codeRef.current?.focus());
  };

  const withPassword = async () => {
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Enter a valid email address.");
    if (mode === "signup") {
      if (!emailEnabled) return setError("Email signup isn’t ready yet. Please use your phone number or Google.");
      if (!name.trim()) return setError("Enter your full name to create an account.");
      if (password.length < 8) return setError("Use a password with at least 8 characters.");
      if (password !== confirmPassword) return setError("Passwords don’t match.");
    } else if (!password) return setError("Enter your password.");
    setBusy(true);
    if (mode === "signup") {
      const result = await signUpWithPassword(email, name, password);
      if (!result.ok) {
        setBusy(false);
        return setError(result.error);
      }
      setStep("verify-email");
      setCode("");
      const sent = await sendEmailVerificationCode(email);
      setBusy(false);
      if (!sent.ok) return setError(sent.error);
      setResendIn(RESEND_AFTER_S);
      requestAnimationFrame(() => codeRef.current?.focus());
    } else {
      const result = await signInWithPassword(email, password);
      setBusy(false);
      if (result.ok) {
        setPassword("");
        router.replace(next);
      } else if (result.needsVerification) {
        setStep("verify-email");
        setCode("");
        setResendIn(RESEND_AFTER_S);
        requestAnimationFrame(() => codeRef.current?.focus());
      } else setError(result.error);
    }
  };

  const resendVerification = async () => {
    setError("");
    setBusy(true);
    const result = await sendEmailVerificationCode(email);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setResendIn(RESEND_AFTER_S);
  };

  const confirm = async (value = code) => {
    setError("");
    if (value.length !== CODE_LENGTH) {
      setError(`Enter the ${CODE_LENGTH}-digit code from the ${method === "email" ? "email" : "text"}.`);
      return;
    }
    setBusy(true);
    if (step === "verify-email") {
      const verified = await verifyEmailVerificationCode(email, value);
      if (!verified.ok) {
        setBusy(false);
        setError(verified.error);
        codeRef.current?.select();
        return;
      }
      const signedIn = await signInWithPassword(email, password);
      setBusy(false);
      if (!signedIn.ok) {
        setError("This email already has an account with a different password. Sign in with an email code or your existing password.");
        return;
      }
      setPassword("");
      setConfirmPassword("");
      router.replace(next);
      return;
    }
    const r = method === "email" ? await verifyEmailCode(email, value, mode === "signup" ? name : undefined) : await verifyCode(phone, value);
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
    if (step === "contact") {
      if (method === "email" && emailAccess === "password") withPassword();
      else requestCode();
    } else if (step === "code" || step === "verify-email") confirm();
    else saveName();
  };

  const withGoogle = async () => {
    setGoogleError("");
    setGoogleBusy(true);
    const r = await signInWithGoogle(next, google ?? undefined);
    // On success the browser is already on its way to Google.
    if (!r.ok) {
      setGoogleBusy(false);
      setGoogleError(r.error);
    }
  };

  const heading = step === "contact" ? (mode === "signup" ? "Create your account" : "Sign in") : step === "verify-email" ? "Verify your email" : step === "code" ? `Enter the code we ${method === "email" ? "emailed" : "texted"} you` : "What should we call you?";
  const sub =
    step === "contact"
      ? mode === "signup" ? "Join volt. with a verified email or phone number." : "Choose how you’d like to get back to your account."
      : step === "code"
        ? `Sent to ${method === "email" ? email.trim().toLowerCase() : localPhone(toE164(phone))}.`
        : step === "verify-email"
          ? `Enter the code sent to ${email.trim().toLowerCase()} to activate your password.`
        : "This goes on your orders and repair tickets.";

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-surface md:flex-row">
      {/* brand panel: a slideshow of the products and promises. A compact header on phones so the form stays in view */}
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
        <SignInSlides />
      </section>

      <main className="flex flex-1 flex-col px-5 pb-10 pt-8 md:px-12 md:py-8 lg:px-16">
        <div className="hidden justify-end md:flex">
          <Link href="/" className="flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink-2 hover:text-ink">
            Keep shopping <Icon name="right" size={14} strokeWidth={2} />
          </Link>
        </div>

        <form onSubmit={submit} noValidate className="mx-auto flex w-full max-w-[380px] flex-1 flex-col gap-6 md:justify-center">
          {/* keyed by step so each step arrives with the same short rise */}
          <div key={`${step}-${mode}-${method}-${emailAccess}`} className="animate-fade-up flex flex-col gap-1.5">
            <h1 className="font-display text-[30px] font-bold leading-[1.1] tracking-[-0.03em]">{heading}</h1>
            <p className="text-[15px] text-ink-2">{sub}</p>
          </div>

            {!enabled && (
              <p className="rounded-[10px] border border-line px-3.5 py-3 text-[13px] font-medium text-ink-2">
                Accounts aren’t switched on yet. You can still shop, check out and book repairs without one.
              </p>
            )}

            {step === "contact" && (
              <div className="grid grid-cols-2 rounded-xl bg-white p-1 ring-1 ring-line" aria-label="Account action">
                {(["signin", "signup"] as const).map((value) => (
                  <button key={value} type="button" onClick={() => { setMode(value); setError(""); }} aria-pressed={mode === value} className={`min-h-11 rounded-[9px] text-sm font-bold transition-colors ${mode === value ? "bg-ink text-white" : "text-ink-2 hover:text-ink"}`}>
                    {value === "signin" ? "Sign in" : "Sign up"}
                  </button>
                ))}
              </div>
            )}

            {step === "contact" && google && (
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

            {step === "contact" && (
              <div className="grid grid-cols-2 gap-2" aria-label="Sign-in method">
                {(["email", "phone"] as const).map((value) => (
                  <button key={value} type="button" onClick={() => { setMethod(value); setError(""); }} aria-pressed={method === value} className={`min-h-11 rounded-xl border text-sm font-bold transition-colors ${method === value ? "border-ink bg-ink/5 text-ink" : "border-line text-ink-2 hover:border-ink/40"}`}>
                    {value === "email" ? "Email" : "Phone"}
                  </button>
                ))}
              </div>
            )}

            {step === "contact" && method === "email" && (
              <div className="grid grid-cols-2 gap-2" aria-label="Email sign-in option">
                {(["code", "password"] as const).map((value) => (
                  <button key={value} type="button" onClick={() => { setEmailAccess(value); setError(""); }} aria-pressed={emailAccess === value} className={`min-h-11 rounded-xl border text-sm font-semibold transition-colors ${emailAccess === value ? "border-action bg-action/10 text-ink" : "border-line text-ink-2 hover:border-ink/40"}`}>
                    {value === "code" ? "One-time code" : "Password"}
                  </button>
                ))}
              </div>
            )}

            {step === "contact" && method === "email" && mode === "signup" && (
              <Field label="Full name" error={error.includes("full name") ? error : undefined} htmlFor="f-signup-name">
                <input id="f-signup-name" name="name" type="text" autoComplete="name" placeholder="Adaeze Okafor" className="input" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={error.includes("full name")} aria-describedby={error.includes("full name") ? "f-err" : undefined} />
              </Field>
            )}

            {step === "contact" && method === "email" && (
              <Field label="Email address" error={!/full name|password/i.test(error) ? error : undefined} htmlFor="f-email">
                <input id="f-email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" className="input" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error && !/full name|password/i.test(error)} aria-describedby={error && !/full name|password/i.test(error) ? "f-err" : undefined} autoFocus={!google} />
                {!emailEnabled && enabled && <p className="text-[13px] text-ink-2">{emailAccess === "password" && mode === "signin" ? "Email codes are unavailable, but existing verified accounts can sign in with a password." : "Email codes aren’t configured yet. You can use phone or Google."}</p>}
              </Field>
            )}

            {step === "contact" && method === "email" && emailAccess === "password" && (
              <Field label="Password" htmlFor="f-password" error={/password/i.test(error) ? error : undefined}>
                <input id="f-password" name="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} placeholder={mode === "signup" ? "At least 8 characters" : "Your password"} className="input" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={/password/i.test(error)} aria-describedby={/password/i.test(error) ? "f-err" : undefined} />
                {mode === "signin" && <button type="button" className="self-end text-[13px] font-semibold text-ink-2 underline" onClick={() => { setEmailAccess("code"); setError(""); }}>Forgot password? Use a code</button>}
              </Field>
            )}

            {step === "contact" && method === "email" && emailAccess === "password" && mode === "signup" && (
              <Field label="Confirm password" htmlFor="f-confirm-password">
                <input id="f-confirm-password" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} placeholder="Repeat your password" className="input" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
              </Field>
            )}

            {step === "contact" && method === "phone" && (
              <Field label="Phone number" error={error} htmlFor="f-phone">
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
                />
              </Field>
            )}

            {(step === "code" || step === "verify-email") && (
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
                  aria-describedby={error ? "f-err" : (method === "email" ? emailDemoCode : demoCode) ? "f-demo" : undefined}
                />
                {(method === "email" ? emailDemoCode : demoCode) && (
                  <p id="f-demo" className="text-[13px] font-medium text-muted">
                    {method === "email" ? "Email delivery isn’t switched on locally." : "Texts aren’t switched on yet."} Use {method === "email" ? emailDemoCode : demoCode} for now.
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
                {busy ? "One moment…" : step === "contact" ? method === "phone" ? "Text me a code" : emailAccess === "password" ? mode === "signup" ? "Create account" : "Sign in with password" : "Email me a code" : step === "code" ? mode === "signup" ? "Verify and create account" : "Verify and sign in" : step === "verify-email" ? "Verify email and continue" : "Save and continue"}
              </button>

              {(step === "code" || step === "verify-email") && (
                <div className="flex items-center justify-between text-[13px] font-semibold">
                  <button
                    type="button"
                    className="min-h-11 text-ink-2"
                    onClick={() => {
                      setStep("contact");
                      setError("");
                    }}
                  >
                    Change {method === "email" ? "email" : "number"}
                  </button>
                  <button type="button" className="num min-h-11 disabled:text-muted-2" disabled={resendIn > 0 || busy} onClick={step === "verify-email" ? resendVerification : requestCode}>
                    {resendIn > 0 ? `New code in ${resendIn}s` : "Send a new code"}
                  </button>
                </div>
              )}
              {step === "verify-email" && error.includes("already has an account") && (
                <button type="button" className="min-h-11 text-sm font-semibold text-ink underline" onClick={() => { setStep("contact"); setMode("signin"); setEmailAccess("code"); setError(""); }}>
                  Sign in with an email code
                </button>
              )}
            </div>
            <p className="flex items-start gap-2 text-[13px] text-muted">
              <Icon name="lock" size={14} className="mt-0.5 shrink-0" />
              We use your email or phone to verify your account and contact you about orders.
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
