"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import { CODE_LENGTH, RESEND_AFTER_S, requestPasswordReset, resetPasswordWithCode, safeNext, sendCode, sendEmailCode, sendEmailVerificationCode, signInWithGoogle, signInWithPassword, signUpWithPassword, updateName, verifyCode, verifyEmailCode, verifyEmailVerificationCode } from "@/lib/auth";
import { isNigerianPhone } from "@/lib/validate";

export type AuthKind = "signin" | "signup" | "forgot" | "verify" | "code" | "phone";
type VerifyKind = "signup" | "reset" | "email" | "phone";
type Props = { kind: AuthKind; enabled: boolean; emailEnabled: boolean; google: "neon" | "own" | null; demoCode?: string; emailDemoCode?: string };

const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
const follow = (path: string, next: string) => `${path}?next=${encodeURIComponent(next)}`;
const verifyUrl = (flow: VerifyKind, identifier: string, next: string) => `/verify?flow=${flow}&${flow === "phone" ? "phone" : "email"}=${encodeURIComponent(identifier.trim().toLowerCase())}&next=${encodeURIComponent(next)}`;

function Field({ label, htmlFor, children, aside }: { label: string; htmlFor: string; children: ReactNode; aside?: ReactNode }) {
  return <div className="flex flex-col gap-2">
    <div className="flex items-center justify-between gap-3"><label htmlFor={htmlFor} className="text-[13px] font-bold text-ink">{label}</label>{aside}</div>
    {children}
  </div>;
}

function PasswordField({ id, value, onChange, show, toggle, autoComplete, placeholder = "Enter your password" }: { id: string; value: string; onChange: (value: string) => void; show: boolean; toggle: () => void; autoComplete: string; placeholder?: string }) {
  return <div className="relative">
    <input id={id} name={id} type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} placeholder={placeholder} minLength={8} required className="input w-full pr-20" />
    <button type="button" onClick={toggle} aria-label={show ? "Hide password" : "Show password"} className="absolute inset-y-1 right-1 min-w-16 rounded-[8px] px-2 text-[13px] font-bold text-ink-2 hover:bg-ground">{show ? "Hide" : "Show"}</button>
  </div>;
}

function GoogleMark() {
  return <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" /><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" /><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" /><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" /></svg>;
}

export function AuthFlow({ kind, enabled, emailEnabled, google, demoCode, emailDemoCode }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const flow: VerifyKind = params.get("flow") === "signup" || params.get("flow") === "reset" || params.get("flow") === "phone" ? params.get("flow") as VerifyKind : "email";
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [phone, setPhone] = useState(params.get("phone") ?? "");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [otp, setOtp] = useState("");
  const [show, setShow] = useState(false);
  const [nameStep, setNameStep] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState(params.get("error") === "google" ? "Google sign-in didn’t finish. Please try again." : "");
  const [resendIn, setResendIn] = useState(kind === "verify" ? RESEND_AFTER_S : 0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || !enabled) return;
    setError("");
    if (kind !== "phone" && kind !== "verify" && !validEmail(email)) return setError("Enter a valid email address.");
    if (kind === "phone" && !isNigerianPhone(phone)) return setError("Enter an 11-digit Nigerian phone number.");
    if (kind === "signup" && !name.trim()) return setError("Enter your full name.");
    if ((kind === "signup" || (kind === "verify" && flow === "reset")) && password.length < 8) return setError("Use a password with at least 8 characters.");
    if (kind === "verify" && !nameStep && (flow === "phone" ? !isNigerianPhone(phone) : !validEmail(email))) return setError("Return to the previous page and enter your email or phone number.");
    if (kind === "verify" && !nameStep && otp.length !== CODE_LENGTH) return setError("Enter the 6-digit code we sent you.");
    if (kind === "verify" && flow === "reset" && password !== confirm) return setError("Passwords don’t match.");
    if (kind === "verify" && nameStep && !name.trim()) return setError("Enter the name we should put on your orders.");
    if ((kind === "signup" || kind === "code" || kind === "forgot") && !emailEnabled) return setError("Email delivery isn’t available yet. Please try another sign-in method.");

    setBusy(true);
    try {
      if (kind === "signin") {
        if (!password) return setError("Enter your password.");
        const result = await signInWithPassword(email, password);
        setPassword("");
        if (result.ok) router.replace(next);
        else if (result.needsVerification) router.push(verifyUrl("signup", email, next));
        else setError(result.error);
      } else if (kind === "signup") {
        const result = await signUpWithPassword(email, name, password);
        if (!result.ok) return setError(result.error);
        const sent = await sendEmailVerificationCode(email);
        if (!sent.ok) return setError(`${sent.error} You can request another code on the verification page.`);
        router.push(verifyUrl("signup", email, next));
      } else if (kind === "forgot") {
        const result = await requestPasswordReset(email);
        if (!result.ok) return setError(result.error);
        router.push(verifyUrl("reset", email, next));
      } else if (kind === "code" || kind === "phone") {
        const result = kind === "code" ? await sendEmailCode(email) : await sendCode(phone);
        if (!result.ok) return setError(result.error);
        router.push(verifyUrl(kind === "code" ? "email" : "phone", kind === "code" ? email : phone, next));
      } else if (nameStep) {
        const result = await updateName(name);
        if (!result.ok) return setError(result.error);
        router.replace(next);
      } else if (flow === "reset") {
        const result = await resetPasswordWithCode(email, otp, password);
        if (!result.ok) return setError(result.error);
        setPassword(""); setConfirm("");
        router.replace(`${follow("/sign-in", next)}&reset=1&email=${encodeURIComponent(email)}`);
      } else if (flow === "signup") {
        const result = await verifyEmailVerificationCode(email, otp);
        if (!result.ok) return setError(result.error);
        router.replace(`${follow("/sign-in", next)}&verified=1&email=${encodeURIComponent(email)}`);
      } else {
        const result = flow === "phone" ? await verifyCode(phone, otp) : await verifyEmailCode(email, otp);
        if (!result.ok) return setError(result.error);
        if (result.isNew) setNameStep(true);
        else router.replace(next);
      }
    } finally { setBusy(false); }
  };

  const resend = async () => {
    if (busy || resendIn > 0) return;
    setError(""); setBusy(true);
    try {
      const result = flow === "phone" ? await sendCode(phone) : flow === "signup" ? await sendEmailVerificationCode(email) : flow === "reset" ? await requestPasswordReset(email) : await sendEmailCode(email);
      if (!result.ok) setError(result.error);
      else setResendIn(RESEND_AFTER_S);
    } finally { setBusy(false); }
  };

  const withGoogle = async () => {
    if (!google) return;
    setError(""); setGoogleBusy(true);
    const result = await signInWithGoogle(next, google);
    if (!result.ok) { setError(result.error); setGoogleBusy(false); }
  };

  const headings: Record<AuthKind, [string, string]> = {
    signin: ["Welcome back", "Sign in to your volt. account."],
    signup: ["Create your account", "A few details, then we’ll verify your email."],
    forgot: ["Forgot your password?", "Enter your email and we’ll send a reset code."],
    code: ["Sign in with a code", "We’ll email you a one-time sign-in code."],
    phone: ["Use your phone number", "We’ll text you a one-time sign-in code."],
    verify: nameStep ? ["What should we call you?", "This name will appear on your orders."] : flow === "reset" ? ["Reset your password", `Enter the code sent to ${email || "your email"} and choose a new password.`] : ["Check your messages", `Enter the 6-digit code sent to ${flow === "phone" ? phone || "your phone" : email || "your email"}.`],
  };
  const [title, description] = headings[kind];
  const back = kind === "verify" ? flow === "reset" ? follow("/forgot-password", next) : flow === "phone" ? follow("/sign-in/phone", next) : flow === "email" ? follow("/sign-in/code", next) : follow("/sign-up", next) : kind === "signin" ? "/shop" : follow("/sign-in", next);

  return <div className="min-h-screen bg-ground text-ink">
    <header className="mx-auto flex w-full max-w-[1160px] items-center justify-between px-5 py-5 sm:px-8 lg:py-8">
      <Link href="/" aria-label="volt. home" className="flex items-center gap-2.5"><span className="grid h-9 w-9 place-items-center rounded-[11px] bg-action"><Icon name="bolt" size={19} /></span><span className="font-display text-[23px] font-bold tracking-[-0.04em]">volt.</span></Link>
      <Link href={back} className="flex min-h-11 items-center gap-1.5 text-[13px] font-bold text-ink-2 hover:text-ink"><Icon name="left" size={15} /> {kind === "signin" ? "Back to shop" : kind === "verify" ? "Change details" : "Back to sign in"}</Link>
    </header>
    <main className="mx-auto grid w-full max-w-[1160px] gap-8 px-5 pb-12 pt-5 sm:px-8 lg:grid-cols-[minmax(0,500px)_minmax(0,1fr)] lg:items-stretch lg:gap-12 lg:py-8">
      <section className="rounded-[24px] border border-line bg-surface px-6 py-8 shadow-[0_18px_60px_rgba(20,25,20,0.05)] sm:px-10 sm:py-10 lg:py-12">
        <div className="mb-8"><p className="mb-4 text-[12px] font-extrabold uppercase tracking-[0.18em] text-accent">Your account</p><h1 className="font-display text-[33px] font-bold leading-[1.1] tracking-[-0.045em] sm:text-[40px]">{title}</h1><p className="mt-3 max-w-[360px] text-[15px] leading-6 text-ink-2">{description}</p></div>
        {!enabled && <p role="status" className="mb-5 rounded-[10px] bg-ground p-3 text-sm text-ink-2">Accounts aren’t switched on yet. You can still browse and shop.</p>}
        {(params.get("verified") === "1" || params.get("reset") === "1") && kind === "signin" && <p role="status" className="mb-5 rounded-[10px] bg-action/20 px-3 py-2.5 text-sm font-semibold">{params.get("reset") === "1" ? "Password updated. Sign in with your new password." : "Email verified. You can sign in now."}</p>}
        <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
          {kind === "signup" && <Field label="Full name" htmlFor="auth-name"><input id="auth-name" name="name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" required className="input w-full" /></Field>}
          {(kind === "signin" || kind === "signup" || kind === "forgot" || kind === "code") && <Field label="Email address" htmlFor="auth-email"><input id="auth-email" name="email" type="email" inputMode="email" autoComplete={kind === "signin" ? "username" : "email"} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required className="input w-full" /></Field>}
          {kind === "phone" && <Field label="Phone number" htmlFor="auth-phone"><input id="auth-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0803 412 5590" required className="input w-full" /></Field>}
          {(kind === "signin" || kind === "signup") && <Field label="Password" htmlFor="auth-password" aside={kind === "signin" ? <Link href={follow("/forgot-password", next)} className="text-[13px] font-bold text-accent hover:underline">Forgot password?</Link> : undefined}><PasswordField id="auth-password" value={password} onChange={setPassword} show={show} toggle={() => setShow(!show)} autoComplete={kind === "signup" ? "new-password" : "current-password"} placeholder={kind === "signup" ? "At least 8 characters" : "Enter your password"} /></Field>}
          {kind === "verify" && (nameStep ? <Field label="Full name" htmlFor="auth-name"><input id="auth-name" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required className="input w-full" /></Field> : <>
            <Field label="6-digit code" htmlFor="auth-code"><input id="auth-code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={CODE_LENGTH} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))} placeholder="••••••" required className="input w-full text-center font-mono text-[22px] tracking-[0.45em]" /></Field>
            {(flow === "phone" ? demoCode : emailDemoCode) && <p className="-mt-2 text-[13px] text-muted">Local preview code: {flow === "phone" ? demoCode : emailDemoCode}</p>}
            {flow === "reset" && <><Field label="New password" htmlFor="auth-password"><PasswordField id="auth-password" value={password} onChange={setPassword} show={show} toggle={() => setShow(!show)} autoComplete="new-password" placeholder="At least 8 characters" /></Field><Field label="Confirm new password" htmlFor="auth-confirm"><input id="auth-confirm" name="confirm" type={show ? "text" : "password"} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required className="input w-full" /></Field></>}
          </>)}
          {error && <p id="auth-error" role="alert" className="rounded-[10px] bg-red-50 px-3 py-2.5 text-[13px] font-semibold text-danger">{error}</p>}
          <button type="submit" disabled={!enabled || busy} className="btn btn-primary mt-1 min-h-[50px] w-full text-[15px] font-bold disabled:opacity-50">{busy ? "Please wait…" : kind === "signin" ? "Sign in" : kind === "signup" ? "Create account" : kind === "forgot" ? "Send reset code" : kind === "phone" ? "Text me a code" : kind === "code" ? "Email me a code" : nameStep ? "Save and continue" : flow === "reset" ? "Reset password" : flow === "signup" ? "Verify email" : "Verify and sign in"}<Icon name="right" size={16} /></button>
        </form>
        {kind === "verify" && !nameStep && <div className="mt-4 flex items-center justify-between text-[13px]"><span className="text-muted">Didn’t get the code?</span><button type="button" onClick={resend} disabled={resendIn > 0 || busy} className="font-bold text-accent disabled:text-muted">{resendIn ? `Resend in ${resendIn}s` : "Send a new code"}</button></div>}
        {(kind === "signin" || kind === "signup") && <div className="mt-6">
          {google && <><div className="mb-5 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div><button type="button" disabled={!enabled || googleBusy} onClick={withGoogle} className="btn btn-outline min-h-[50px] w-full gap-3 text-[14px] font-bold disabled:opacity-50"><GoogleMark />{googleBusy ? "Opening Google…" : "Continue with Google"}</button></>}
          <p className="mt-6 text-center text-[14px] text-ink-2">{kind === "signin" ? "New to volt.?" : "Already have an account?"} <Link href={follow(kind === "signin" ? "/sign-up" : "/sign-in", next)} className="font-bold text-ink underline underline-offset-4">{kind === "signin" ? "Create account" : "Sign in"}</Link></p>
        </div>}
        {kind === "signin" && <div className="mt-6 border-t border-line pt-5 text-center text-[13px] font-semibold text-muted">Or <Link href={follow("/sign-in/code", next)} className="text-accent hover:underline">use an email code</Link> · <Link href={follow("/sign-in/phone", next)} className="text-accent hover:underline">use your phone</Link></div>}
        {kind === "signup" && <p className="mt-5 text-center text-[13px] text-muted">Prefer a code? <Link href={follow("/sign-in/code", next)} className="font-bold text-accent hover:underline">Continue with email OTP</Link></p>}
        {(kind === "forgot" || kind === "code" || kind === "phone") && <p className="mt-6 text-center text-[14px] text-ink-2">Remember your password? <Link href={follow("/sign-in", next)} className="font-bold text-ink underline underline-offset-4">Sign in</Link></p>}
      </section>
      <aside className="relative hidden min-h-[650px] overflow-hidden rounded-[26px] bg-ink p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-20 -top-20 h-[360px] w-[360px] rounded-full border-[70px] border-action/10" aria-hidden="true" />
        <div className="relative"><span className="inline-flex rounded-full border border-white/20 px-3 py-1.5 text-xs font-bold tracking-wide text-action">VOLT ACCOUNT</span><h2 className="mt-8 max-w-[400px] font-display text-[42px] font-bold leading-[1.08] tracking-[-0.04em]">A better way to find your next device.</h2><p className="mt-5 max-w-[320px] text-[16px] leading-7 text-white/65">Save the phones you love, follow your order, and keep every repair in one place.</p></div>
        <div className="relative grid grid-cols-3 gap-3 border-t border-white/15 pt-6 text-[12px] font-semibold text-white/70"><span>Checked devices</span><span>Secure checkout</span><span>Order updates</span></div>
      </aside>
    </main>
  </div>;
}
