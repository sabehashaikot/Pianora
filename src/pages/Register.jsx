import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Loader2, ArrowRight } from "lucide-react";
import AuthShell from "@/components/AuthShell";
import GoogleIcon from "@/components/GoogleIcon";
import { safeReturnTo } from "@/lib/authReturnTo";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState("account"); // account | verify | profile
  const [otp, setOtp] = useState("");
  const [profile, setProfile] = useState({ grade: 6, years_playing: 1, skill_level: "Beginner", lesson_day: "Monday" });
  const [sessionReady, setSessionReady] = useState(false);

  const returnTo = safeReturnTo();

  // CRITICAL: The SDK client is created at module-load time with whatever token
  // is in localStorage (base44_access_token). If a previous login (e.g. the
  // Gmail admin) left a stale token there, register() and verifyOtp send it
  // and the server looks up the WRONG user — the OTP is rejected even when
  // the code is correct.
  //
  // We must clear the token BEFORE any SDK call is made. app-params.js strips
  // the localStorage token at module load when ?clear_access_token=true is in
  // the URL. So on first visit we redirect to that URL, blocking the form
  // (via sessionReady=false) until the redirect completes and the token is gone.
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const isClean = urlParams.get("clear_access_token") === "true";
    if (isClean) {
      // Token already stripped by app-params.js — safe to show the form.
      setSessionReady(true);
      return;
    }
    const buildUrl = () =>
      "/register?clear_access_token=true" + (returnTo !== "/" ? "&returnTo=" + encodeURIComponent(returnTo) : "");
    // ALWAYS log out to clear the HTTP-only session cookie — even if
    // isAuthenticated() returns false (it may check localStorage, not the
    // cookie). A stale cookie makes verifyOtp look up the wrong user.
    try { base44.auth.logout(buildUrl()); } catch {}
    // Also clear localStorage tokens directly (don't rely on app-params.js).
    try {
      window.localStorage.removeItem("base44_access_token");
      window.localStorage.removeItem("token");
    } catch {}
    // Fallback: if logout() didn't redirect within 2s, force the redirect.
    setTimeout(() => { try { window.location.replace(buildUrl()); } catch {} }, 2000);
  }, []);

  const handleAccount = async (e) => {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const cleanEmail = email.trim();
      await base44.auth.register({ email: cleanEmail, password });
      // Store username and password in sessionStorage as a safety net against
      // any page reload between steps.
      try { sessionStorage.setItem('cadence_reg_username', username); } catch {}
      try { sessionStorage.setItem('cadence_reg_password', password); } catch {}
      try { sessionStorage.setItem('cadence_reg_email', cleanEmail); } catch {}
      setStep("verify");
    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setError("");
    setLoading(true);
    const cleanEmail = email.trim();
    const cleanOtp = otp.trim();
    const regPassword = password || (() => { try { return sessionStorage.getItem('cadence_reg_password') || ''; } catch { return ''; } })();
    try {
      // Step 1: Verify the OTP code the user received.
      await base44.auth.verifyOtp({ email: cleanEmail, otpCode: cleanOtp });
    } catch (err) {
      const msg = (err.message || "Invalid verification code").toLowerCase();
      if (msg.includes("user not found") || msg.includes("not found")) {
        setError("Your account could not be found. Please register again below.");
        setTimeout(() => { setStep("account"); setOtp(""); setError(""); }, 1800);
      } else {
        setError(err.message || "Invalid verification code");
      }
      setLoading(false);
      return;
    }
    // Step 2: Log in to establish the auth session (token is auto-stored by the SDK).
    try {
      const loginRes = await base44.auth.loginViaEmailPassword(cleanEmail, regPassword);
      const token = loginRes?.access_token;
      if (token) base44.auth.setToken(token);
    } catch (err) {
      // verifyOtp succeeded but login failed — the account IS verified, so the
      // issue is likely credentials or a transient error. Show a specific message.
      setError("Email verified, but could not sign in: " + (err.message || "Unknown error"));
      setLoading(false);
      return;
    }
    // Step 3: Proceed to profile setup.
    setStep("profile");
    setLoading(false);
  };

  const handleResend = async () => {
    try {
      await base44.auth.resendOtp(email.trim());
    } catch (err) {
      const msg = (err.message || "").toLowerCase();
      if (msg.includes("user not found") || msg.includes("not found")) {
        setError("Your account could not be found. Please register again below.");
        setTimeout(() => { setStep("account"); setOtp(""); setError(""); }, 1800);
      }
    }
  };

  const handleGoogle = () => base44.auth.loginWithProvider("google", returnTo);

  const handleProfile = async () => {
    setError("");
    setLoading(true);
    try {
      // Read username from state, falling back to sessionStorage if state was lost.
      const savedUsername = username || (() => {
        try { return sessionStorage.getItem('cadence_reg_username') || ''; } catch { return ''; }
      })();
      await base44.auth.updateMe({
        username: savedUsername,
        grade: Number(profile.grade),
        years_playing: Number(profile.years_playing),
        skill_level: profile.skill_level,
        lesson_day: profile.lesson_day,
      });
      // Verify the save persisted by re-fetching the user, and stash the
      // result in sessionStorage as a fallback for pages whose own me()
      // call might race the redirect.
      const freshMe = await base44.auth.me().catch(() => null);
      if (freshMe) {
        try { sessionStorage.setItem('cadence_profile_cache', JSON.stringify(freshMe)); } catch {}
      }
      try { sessionStorage.removeItem('cadence_reg_username'); } catch {}
      try { sessionStorage.removeItem('cadence_reg_password'); } catch {}
      try { sessionStorage.removeItem('cadence_reg_email'); } catch {}
      window.location.href = returnTo;
    } catch (err) {
      setError(err.message || "Could not save your profile");
    } finally {
      setLoading(false);
    }
  };

  if (!sessionReady) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (step === "verify") {
    return (
      <AuthShell>
        <h1 className="font-display text-2xl font-semibold">Verify your email</h1>
        <p className="text-sm text-muted-foreground mt-1 mb-6">
          We sent a code to <span className="font-semibold text-foreground">{email}</span>. Enter it below.
        </p>

        {error && <div className="mb-4 p-3 rounded-2xl bg-destructive/10 text-destructive text-sm">{error}</div>}

        <div className="flex justify-center mb-6">
          <InputOTP maxLength={6} value={otp} onChange={(v) => setOtp(v)}>
            <InputOTPGroup>
              <InputOTPSlot index={0} />
              <InputOTPSlot index={1} />
              <InputOTPSlot index={2} />
              <InputOTPSlot index={3} />
              <InputOTPSlot index={4} />
              <InputOTPSlot index={5} />
            </InputOTPGroup>
          </InputOTP>
        </div>

        <button onClick={handleVerify} disabled={loading || otp.length < 6} className="btn-primary w-full h-12">
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Verifying…
            </>
          ) : (
            "Verify"
          )}
        </button>
        <button onClick={handleResend} className="w-full mt-3 text-sm text-primary font-semibold hover:underline">
          Resend code
        </button>
      </AuthShell>
    );
  }

  if (step === "profile") {
    return (
      <AuthShell>
        <h1 className="font-display text-2xl font-semibold">Profile setup</h1>
        <p className="text-sm text-muted-foreground mt-1 mb-6">A few details so Cadence can tailor your practice.</p>

        {error && <div className="mb-4 p-3 rounded-2xl bg-destructive/10 text-destructive text-sm">{error}</div>}

        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Grade (6–12)</label>
            <select
              value={profile.grade}
              onChange={(e) => setProfile({ ...profile, grade: e.target.value })}
              className="mt-1.5 w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {[6, 7, 8, 9, 10, 11, 12].map((g) => (
                <option key={g} value={g}>Grade {g}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Years playing</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={profile.years_playing}
              onChange={(e) => setProfile({ ...profile, years_playing: e.target.value })}
              className="mt-1.5 w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Skill level</label>
            <select
              value={profile.skill_level}
              onChange={(e) => setProfile({ ...profile, skill_level: e.target.value })}
              className="mt-1.5 w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Lesson day</label>
            <select
              value={profile.lesson_day}
              onChange={(e) => setProfile({ ...profile, lesson_day: e.target.value })}
              className="mt-1.5 w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {DAYS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <button onClick={handleProfile} disabled={loading} className="btn-primary w-full h-12">
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Saving…
              </>
            ) : (
              <>
                Continue <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      footer={
        <>
          Already have an account?{" "}
          <Link
            to={"/login" + (returnTo !== "/" ? "?returnTo=" + encodeURIComponent(returnTo) : "")}
            className="text-primary font-semibold hover:underline"
          >
            Log in
          </Link>
        </>
      }
    >
      <h1 className="font-display text-2xl font-semibold">Create your account</h1>
      <p className="text-sm text-muted-foreground mt-1 mb-6">Start your practice journey with Cadence.</p>

      <button
        onClick={handleGoogle}
        className="w-full h-12 rounded-full border border-border bg-card text-sm font-semibold flex items-center justify-center gap-2 mb-5 hover:bg-secondary/50 transition active:scale-[0.98]"
      >
        <GoogleIcon className="w-5 h-5" />
        Continue with Google
      </button>

      <div className="relative mb-5">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-[11px] uppercase tracking-wide">
          <span className="bg-card px-3 text-muted-foreground">or</span>
        </div>
      </div>

      {error && <div className="mb-4 p-3 rounded-2xl bg-destructive/10 text-destructive text-sm">{error}</div>}

      <form onSubmit={handleAccount} className="space-y-4">
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Email</label>
          <input
            type="email"
            autoComplete="email"
            autoFocus
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            required
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Username</label>
          <input
            type="text"
            autoComplete="username"
            placeholder="pianist_alex"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="mt-1.5 w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            required
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Password</label>
          <input
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            required
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Confirm password</label>
          <input
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mt-1.5 w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            required
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full h-12">
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Creating account…
            </>
          ) : (
            "Create account"
          )}
        </button>
      </form>
    </AuthShell>
  );
}