"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EpcmstLogo } from "@/components/EpcmstLogo";
import { useAuth } from "@/lib/AuthContext";
import { PASSWORD_MIN_LENGTH } from "@/lib/passwordRules";

const field = "mt-1 h-9 w-full rounded border border-line bg-surface px-3 text-[13px] outline-none focus:border-neutral-500";
// Supabase allows about one reset email a minute for an address; the button waits the same time.
const RESET_COOLDOWN_SECONDS = 60;

export default function LoginPage() {
  const { user, loading, redirectError, signIn, signUp, resendConfirmation, requestPasswordReset, signInWithMagicLink, signInWithGoogle } = useAuth();
  const router = useRouter();

  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [resetSent, setResetSent] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>();
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [resending, setResending] = useState(false);

  const [magicEmail, setMagicEmail] = useState("");
  const [magicSent, setMagicSent] = useState(false);
  const [magicBusy, setMagicBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace("/scan");
  }, [loading, user, router]);

  useEffect(() => {
    if (redirectError) setError(redirectError);
  }, [redirectError]);

  // After a successful reset the person is sent back here with ?reset=done; the home page's
  // "Create an account" opens the sign-up tab with ?mode=signup.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("reset") === "done") {
      setNotice("Your password was updated. Sign in with your new password.");
      window.history.replaceState(null, "", "/login");
    } else if (params.get("mode") === "signup") {
      setMode("signup");
    }
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  function switchMode(next: "signin" | "signup" | "reset") {
    setMode(next);
    setError(null);
    setErrorCode(undefined);
    setNotice(null);
    setResetSent(false);
  }

  async function handleResetSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || cooldown > 0) return;
    setError(null);
    setResetBusy(true);
    const { error: resetError } = await requestPasswordReset(email.trim());
    setResetBusy(false);
    if (resetError) {
      setError(resetError);
      return;
    }
    // The same message every time, so the form never reveals which addresses have an account.
    setResetSent(true);
    setCooldown(RESET_COOLDOWN_SECONDS);
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setErrorCode(undefined);
    setNotice(null);
    setBusy(true);
    if (mode === "signin") {
      const { error, code } = await signIn(email.trim(), password);
      if (error) {
        setError(error);
        setErrorCode(code);
      }
    } else {
      if (!agreed) {
        setError("Please read and agree to the privacy note to create an account.");
        setBusy(false);
        return;
      }
      const result = await signUp(email.trim(), password, { firstName: firstName.trim(), lastName: lastName.trim() });
      if (result.error) {
        setError(result.error);
        setErrorCode(result.code);
      } else if (result.alreadyRegistered) {
        setMode("signin");
        setError("An account with this email already exists. Sign in below, or use a magic link if you never set a password.");
      } else if (result.needsConfirmation) {
        setNotice(`Account created. We emailed a confirmation link to ${email.trim()}. Open it, then come back and sign in. It can take a minute, so check spam too.`);
        setErrorCode("email_not_confirmed");
      }
      // With a session the guard above redirects into the app.
    }
    setBusy(false);
  }

  async function handleResend() {
    setResending(true);
    const { error } = await resendConfirmation(email.trim());
    setResending(false);
    if (error) {
      setError(error);
      setNotice(null);
    } else {
      setError(null);
      setNotice(`Confirmation email sent again to ${email.trim()}.`);
    }
  }

  async function handleMagicLink() {
    if (!magicEmail.trim()) return;
    setError(null);
    setMagicBusy(true);
    const { error, code } = await signInWithMagicLink(magicEmail.trim());
    setMagicBusy(false);
    if (!error) setMagicSent(true);
    else {
      setError(error);
      setErrorCode(code);
    }
  }

  if (loading || user) return null;

  return (
    <div className="grid min-h-screen place-items-center bg-canvas px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center">
          <h1>
            <EpcmstLogo className="h-16 w-auto" />
          </h1>
          <p className="mt-3 text-[13px] text-muted">{mode === "signup" ? "Create an account to start finding projects." : "Sign in to continue to your pipeline."}</p>
        </div>

        {mode === "reset" ? (
          <div className="mt-8 rounded-lg border border-line bg-surface p-6 shadow-sm">
            <h2 className="text-[15px] font-semibold">Reset your password</h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-neutral-500">
              Enter the email you signed up with. We&apos;ll send a link to choose a new password.
            </p>
            <form onSubmit={handleResetSubmit} className="mt-4 space-y-3 text-[12.5px] font-medium text-neutral-700">
              <label className="block">
                Email
                <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
              </label>
              {error && <p role="alert" className="text-[12px] font-normal leading-relaxed text-red-600">{error}</p>}
              {resetSent && (
                <p role="status" className="rounded border border-brand-line bg-brand-soft px-3 py-2 text-[12px] font-normal leading-relaxed text-brand-dark">
                  If that email has an account, we sent a link to reset the password. It can take a minute, so check spam too. Open the link in this same browser.
                </p>
              )}
              <button type="submit" disabled={resetBusy || cooldown > 0} className="h-9 w-full rounded bg-action text-[12.5px] font-semibold text-white transition-colors hover:bg-action-hover disabled:opacity-50">
                {resetBusy ? "Sending…" : cooldown > 0 ? `Send again in ${cooldown}s` : resetSent ? "Send Again" : "Send Reset Link"}
              </button>
            </form>
            <button type="button" onClick={() => switchMode("signin")} className="mt-4 text-[12.5px] font-medium text-brand-dark underline">
              ← Back to Sign In
            </button>
          </div>
        ) : (
        <div className="mt-8 rounded-lg border border-line bg-surface p-6 shadow-sm">
          <div className="flex rounded-md border border-line p-0.5 text-[12.5px] font-medium">
            <button onClick={() => switchMode("signin")} className={`flex-1 rounded py-1.5 transition-colors ${mode === "signin" ? "bg-action text-white" : "text-neutral-600 hover:text-ink"}`}>
              Sign In
            </button>
            <button onClick={() => switchMode("signup")} className={`flex-1 rounded py-1.5 transition-colors ${mode === "signup" ? "bg-action text-white" : "text-neutral-600 hover:text-ink"}`}>
              Sign Up
            </button>
          </div>

          <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-3 text-[12.5px] font-medium text-neutral-700">
            {mode === "signup" && (
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  First name
                  <input required autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={field} />
                </label>
                <label className="block">
                  Last name
                  <input required autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} className={field} />
                </label>
              </div>
            )}
            <label className="block">
              Email
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
            </label>
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-password">Password</label>
                {mode === "signin" && (
                  <button type="button" onClick={() => switchMode("reset")} className="text-[12px] font-medium text-brand-dark underline">
                    Forgot password?
                  </button>
                )}
              </div>
              <input id="login-password" type="password" required minLength={PASSWORD_MIN_LENGTH} autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
            </div>
            {mode === "signup" && (
              <label className="flex items-start gap-2 text-[12px] font-normal leading-relaxed text-neutral-600">
                <input type="checkbox" required checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[var(--color-brand)]" />
                <span>
                  I have read the{" "}
                  <Link href="/privacy" target="_blank" className="font-medium text-brand-dark underline">
                    privacy note
                  </Link>{" "}
                  and agree to my name, email and the choices I make being stored to run my account.
                </span>
              </label>
            )}
            {error && <p role="alert" className="text-[12px] leading-relaxed text-red-600">{error}</p>}
            {notice && <p role="status" className="rounded border border-brand-line bg-brand-soft px-3 py-2 text-[12px] font-normal leading-relaxed text-brand-dark">{notice}</p>}
            {errorCode === "email_not_confirmed" && email.trim() && (
              <button type="button" onClick={handleResend} disabled={resending} className="text-[12px] font-medium text-brand-dark underline disabled:opacity-50">
                {resending ? "Sending…" : "Resend confirmation email"}
              </button>
            )}
            <button type="submit" disabled={busy} className="h-9 w-full rounded bg-action text-[12.5px] font-semibold text-white transition-colors hover:bg-action-hover disabled:opacity-50">
              {busy ? "Please wait…" : mode === "signin" ? "Sign In" : "Create Account"}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-[11px] text-neutral-400">
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>

          {magicSent ? (
            <p className="rounded border border-brand-line bg-brand-soft px-3 py-2.5 text-[12.5px] text-brand-dark">
              Check your email for the sign-in link. It can take a minute, so check spam too. Open it in this same browser.
            </p>
          ) : (
            <div className="space-y-2">
              <input
                type="email"
                placeholder="you@company.com"
                value={magicEmail}
                onChange={(e) => setMagicEmail(e.target.value)}
                className={field + " !mt-0"}
              />
              <button
                onClick={handleMagicLink}
                disabled={magicBusy}
                className="h-9 w-full rounded border border-line bg-surface text-[12.5px] font-medium text-ink transition-colors hover:bg-neutral-50 disabled:opacity-50"
              >
                {magicBusy ? "Sending…" : "Send Magic Link"}
              </button>
            </div>
          )}

          <button
            onClick={() => signInWithGoogle()}
            className="mt-3 h-9 w-full rounded border border-line bg-surface text-[12.5px] font-medium text-ink transition-colors hover:bg-neutral-50"
          >
            Sign in with Google
          </button>
          <p className="mt-3 text-center text-[11px] leading-relaxed text-neutral-500">
            A magic link or Google sign-in creates an account if you don&apos;t have one. By using either, you agree to the{" "}
            <Link href="/privacy" className="text-brand-dark underline">
              privacy note
            </Link>
            .
          </p>
        </div>
        )}
        <p className="mt-5 flex justify-center gap-4 text-[12px] text-muted">
          <Link href="/" className="hover:text-ink hover:underline">
            ← What is EPCMst?
          </Link>
          <Link href="/privacy" className="hover:text-ink hover:underline">
            Privacy note
          </Link>
        </p>
      </div>
    </div>
  );
}
