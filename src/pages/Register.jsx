import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Loader2, ArrowRight } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import AuthShell from "@/components/AuthShell";
import GoogleIcon from "@/components/GoogleIcon";
import { toast } from "@/components/ui/use-toast";
import { safeReturnTo } from "@/lib/authReturnTo";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState("account"); // account | otp | profile
  const [otpCode, setOtpCode] = useState("");
  const [profile, setProfile] = useState({ grade: 6, years_playing: 1, skill_level: "Beginner", lesson_day: "Monday" });

  const returnTo = safeReturnTo();

  // Clear any stale token from a previous session before starting registration.
  // A leftover Authorization header makes verify-otp look up the old user and
  // fail with "User not found".
  useEffect(() => {
    const stale = window.localStorage.getItem("base44_access_token") || window.localStorage.getItem("token");
    if (stale) {
      const url = "/register?clear_access_token=true" + (returnTo !== "/" ? "&returnTo=" + encodeURIComponent(returnTo) : "");
      window.location.replace(url);
    }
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
      const result = await base44.auth.register({ email, password });
      // If the app requires admin approval, register only creates a pending access
      // request — no user exists yet, so the OTP step would fail with "User not found".
      if (result?.access_request_created || result?.status === "pending") {
        setStep("pending");
      } else {
        setStep("otp");
      }
    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setError("");
    setLoading(true);
    try {
      await base44.auth.verifyOtp({ email, otpCode });
      await base44.auth.loginViaEmailPassword(email, password);
      setStep("profile");
    } catch (err) {
      setError(err.message || "Invalid verification code");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    try {
      await base44.auth.resendOtp(email);
      toast({ title: "Code sent", description: "Check your email for the new code." });
    } catch (err) {
      setError(err.message || "Failed to resend code");
    }
  };

  const handleGoogle = () => base44.auth.loginWithProvider("google", returnTo);

  const handleProfile = async () => {
    setError("");
    setLoading(true);
    try {
      await base44.auth.updateMe({
        grade: Number(profile.grade),
        years_playing: Number(profile.years_playing),
        skill_level: profile.skill_level,
        lesson_day: profile.lesson_day,
      });
      window.location.href = returnTo;
    } catch (err) {
      setError(err.message || "Could not save your profile");
    } finally {
      setLoading(false);
    }
  };

  if (step === "pending") {
    return (
      <AuthShell
        footer={
          <>
            Already approved?{" "}
            <Link
              to={"/login" + (returnTo !== "/" ? "?returnTo=" + encodeURIComponent(returnTo) : "")}
              className="text-primary font-semibold hover:underline"
            >
              Log in
            </Link>
          </>
        }
      >
        <h1 className="font-display text-2xl font-semibold">Access requested</h1>
        <p className="text-sm text-muted-foreground mt-1 mb-6">
          We sent your request to <span className="font-semibold text-foreground">{email}</span>. You'll get an email once an admin approves your account, after which you can log in.
        </p>
        <Link to={"/login" + (returnTo !== "/" ? "?returnTo=" + encodeURIComponent(returnTo) : "")} className="btn-primary w-full h-12">
          Back to login
        </Link>
      </AuthShell>
    );
  }

  if (step === "otp") {
    return (
      <AuthShell>
        <h1 className="font-display text-2xl font-semibold">Verify your email</h1>
        <p className="text-sm text-muted-foreground mt-1 mb-6">We sent a code to {email}</p>
        {error && <div className="mb-4 p-3 rounded-2xl bg-destructive/10 text-destructive text-sm">{error}</div>}
        <div className="flex justify-center mb-6">
          <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode} autoFocus autoComplete="one-time-code">
            <InputOTPGroup>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <InputOTPSlot key={i} index={i} />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>
        <button onClick={handleVerify} disabled={loading || otpCode.length < 6} className="btn-primary w-full h-12">
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Verifying…
            </>
          ) : (
            "Verify"
          )}
        </button>
        <p className="text-center text-sm text-muted-foreground mt-4">
          Didn't receive the code?{" "}
          <button onClick={handleResend} className="text-primary font-semibold hover:underline">
            Resend
          </button>
        </p>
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