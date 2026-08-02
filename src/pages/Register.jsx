import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Loader2, ArrowRight } from "lucide-react";
import AuthShell from "@/components/AuthShell";
import GoogleIcon from "@/components/GoogleIcon";
import { safeReturnTo } from "@/lib/authReturnTo";
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const YEARS_OPTIONS = ["Less than 1 year", "1–2 years", "3–5 years", "6–8 years", "9+ years"];
const DAILY_PRACTICE_OPTIONS = ["15 minutes", "30 minutes", "45 minutes", "60 minutes", "90+ minutes"];
const PRIMARY_GOAL_OPTIONS = [
  "Prepare for a Competition",
  "Prepare for a Recital",
  "Prepare for a Piano Exam",
  "Improve Technique",
  "Build a Consistent Practice Habit",
  "Learn Piano for Fun",
];
const UPCOMING_EVENT_OPTIONS = ["None", "Competition", "Recital", "Piano Exam", "Performance"];

export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState("account"); // account | verify | profile
  const [otpCode, setOtpCode] = useState("");
  const [profile, setProfile] = useState({
    grade: 6,
    skill_level: "Beginner",
    years_playing: "1–2 years",
    takes_lessons: true,
    lesson_day: "Monday",
    daily_practice_minutes: "30 minutes",
    practice_days: ["Monday", "Wednesday", "Friday"],
    primary_goal: "",
    upcoming_event_type: "None",
    upcoming_event_date: "",
  });
  const [creating, setCreating] = useState(false);
  // On first visit we redirect to ?clear_access_token=true so app-params.js
  // strips any stale token from localStorage at module load. This prevents
  // the SDK client from using a previous user's token during registration.
  const [sessionReady, setSessionReady] = useState(
    () => { try { return new URLSearchParams(window.location.search).get("clear_access_token") === "true"; } catch { return false; } }
  );

  const returnTo = safeReturnTo();

  useEffect(() => {
    if (sessionReady) return;
    const params = new URLSearchParams(window.location.search);
    params.set("clear_access_token", "true");
    const cleanUrl = `/register?${params.toString()}`;
    // logout() clears the HTTP-only session cookie AND redirects to cleanUrl.
    try { base44.auth.logout(cleanUrl); } catch {}
    // Fallback in case logout() doesn't redirect quickly enough.
    setTimeout(() => { try { window.location.replace(cleanUrl); } catch {} }, 1500);
  }, [sessionReady]);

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
      // register() creates the account but does NOT establish a session —
      // the account is unverified. Store credentials so we can re-verify
      // after the user enters the OTP code the platform just emailed.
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

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    if (!otpCode.trim()) {
      setError("Enter the code from your email");
      return;
    }
    setLoading(true);
    try {
      const cleanEmail = (email || (() => { try { return sessionStorage.getItem('cadence_reg_email') || ''; } catch { return ''; } })()).trim();
      const res = await base44.auth.verifyOtp({ email: cleanEmail, otpCode: otpCode.trim() });
      if (res?.access_token) {
        await base44.auth.setToken(res.access_token);
      }
      setStep("profile");
    } catch (err) {
      setError(err.message || "Verification failed. Check the code and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setLoading(true);
    try {
      const cleanEmail = (email || (() => { try { return sessionStorage.getItem('cadence_reg_email') || ''; } catch { return ''; } })()).trim();
      await base44.auth.resendOtp(cleanEmail);
      setOtpCode("");
    } catch (err) {
      setError(err.message || "Could not resend the code");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = () => base44.auth.loginWithProvider("google", returnTo);

  const handleProfile = async () => {
    setError("");
    if (!profile.primary_goal) {
      setError("Please choose your primary goal");
      return;
    }
    if (profile.takes_lessons && !profile.lesson_day) {
      setError("Please select your lesson day");
      return;
    }
    if (profile.upcoming_event_type && profile.upcoming_event_type !== "None" && !profile.upcoming_event_date) {
      setError("Please choose a date for your upcoming event");
      return;
    }
    setCreating(true);
    try {
      const savedUsername = username || (() => {
        try { return sessionStorage.getItem('cadence_reg_username') || ''; } catch { return ''; }
      })();
      const goalTypeMap = {
        Competition: "competition",
        Recital: "recital",
        "Piano Exam": "audition",
        Performance: "milestone",
      };
      // Save the full onboarding profile so the app can personalize the plan.
      await base44.auth.updateMe({
        username: savedUsername,
        grade: Number(profile.grade),
        years_playing: profile.years_playing,
        skill_level: profile.skill_level,
        takes_lessons: !!profile.takes_lessons,
        lesson_day: profile.takes_lessons ? profile.lesson_day : null,
        daily_practice_minutes: profile.daily_practice_minutes,
        practice_days: profile.practice_days || [],
        primary_goal: profile.primary_goal,
        upcoming_event_type: profile.upcoming_event_type !== "None" ? profile.upcoming_event_type : null,
        upcoming_event_date: profile.upcoming_event_date || null,
      });
      // Create a goal for the upcoming event so Cadence can ramp intensity as it approaches.
      if (profile.upcoming_event_type && profile.upcoming_event_type !== "None" && profile.upcoming_event_date) {
        try {
          await base44.entities.Goal.create({
            title: profile.upcoming_event_type,
            type: goalTypeMap[profile.upcoming_event_type] || "milestone",
            target_date: profile.upcoming_event_date,
            status: "active",
            description: "Added during onboarding",
          });
        } catch {}
      }
      const freshMe = await base44.auth.me().catch(() => null);
      if (freshMe) {
        try { sessionStorage.setItem('cadence_profile_cache', JSON.stringify(freshMe)); } catch {}
      }
      try { sessionStorage.removeItem('cadence_reg_username'); } catch {}
      try { sessionStorage.removeItem('cadence_reg_password'); } catch {}
      try { sessionStorage.removeItem('cadence_reg_email'); } catch {}
      // Hold the "creating" state long enough for the tailoring message to feel real.
      await new Promise((r) => setTimeout(r, 2500));
      window.location.href = returnTo;
    } catch (err) {
      setCreating(false);
      setError(err.message || "Could not save your profile");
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
          We sent a 6-digit code to your email. Enter it below to continue.
        </p>

        {error && <div className="mb-4 p-3 rounded-2xl bg-destructive/10 text-destructive text-sm">{error}</div>}

        <form onSubmit={handleVerify} className="space-y-5">
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Verification code</label>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              placeholder="123456"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-input bg-background px-4 py-3 text-center text-lg tracking-[0.4em] font-mono focus:outline-none focus:ring-2 focus:ring-ring"
              required
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full h-12">
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Verifying…
              </>
            ) : (
              "Verify & continue"
            )}
          </button>
        </form>
        <button
          onClick={handleResend}
          disabled={loading}
          className="w-full mt-3 text-xs font-semibold text-muted-foreground hover:text-foreground transition"
        >
          Didn't get a code? Resend
        </button>
      </AuthShell>
    );
  }

  if (step === "profile") {
    if (creating) {
      return (
        <AuthShell>
          <div className="flex flex-col items-center py-10 text-center">
            <Loader2 className="w-10 h-10 text-primary animate-spin mb-5" />
            <h1 className="font-display text-xl font-semibold">Creating your personalized practice plan…</h1>
            <p className="text-sm text-muted-foreground mt-2">Tailoring Cadence to your goals, schedule, and skill level.</p>
          </div>
        </AuthShell>
      );
    }

    const toggleDay = (d) => {
      setProfile((p) => ({
        ...p,
        practice_days: p.practice_days.includes(d)
          ? p.practice_days.filter((x) => x !== d)
          : [...p.practice_days, d],
      }));
    };

    return (
      <AuthShell>
        <h1 className="font-display text-2xl font-semibold">Profile setup</h1>
        <p className="text-sm text-muted-foreground mt-1 mb-6">A few details so Cadence can tailor your practice.</p>

        {error && <div className="mb-4 p-3 rounded-2xl bg-destructive/10 text-destructive text-sm">{error}</div>}

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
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
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Years playing</label>
            <select
              value={profile.years_playing}
              onChange={(e) => setProfile({ ...profile, years_playing: e.target.value })}
              className="mt-1.5 w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {YEARS_OPTIONS.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Do you currently take piano lessons?</label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {[true, false].map((v) => (
                <button
                  type="button"
                  key={String(v)}
                  onClick={() => setProfile((p) => ({ ...p, takes_lessons: v }))}
                  className={`rounded-2xl border px-4 py-3 text-sm font-semibold transition ${profile.takes_lessons === v ? "border-primary bg-primary/10 text-primary" : "border-input bg-background text-muted-foreground"}`}
                >
                  {v ? "Yes" : "No"}
                </button>
              ))}
            </div>
          </div>

          {profile.takes_lessons && (
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Lesson day</label>
              <select
                value={profile.lesson_day}
                onChange={(e) => setProfile({ ...profile, lesson_day: e.target.value })}
                className="mt-1.5 w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Typical daily practice time</label>
            <select
              value={profile.daily_practice_minutes}
              onChange={(e) => setProfile({ ...profile, daily_practice_minutes: e.target.value })}
              className="mt-1.5 w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {DAILY_PRACTICE_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Which days do you usually practice?</label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {DAYS.map((d) => {
                const active = profile.practice_days.includes(d);
                return (
                  <button
                    type="button"
                    key={d}
                    onClick={() => toggleDay(d)}
                    className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${active ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}
                  >
                    {d.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              What's your primary goal? <span className="text-destructive">*</span>
            </label>
            <select
              value={profile.primary_goal}
              onChange={(e) => setProfile({ ...profile, primary_goal: e.target.value })}
              className="mt-1.5 w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">Select a goal…</option>
              {PRIMARY_GOAL_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Do you have an upcoming event?</label>
            <select
              value={profile.upcoming_event_type}
              onChange={(e) => setProfile({ ...profile, upcoming_event_type: e.target.value, upcoming_event_date: "" })}
              className="mt-1.5 w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {UPCOMING_EVENT_OPTIONS.map((ev) => <option key={ev} value={ev}>{ev}</option>)}
            </select>
          </div>

          {profile.upcoming_event_type && profile.upcoming_event_type !== "None" && (
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Event date</label>
              <input
                type="date"
                value={profile.upcoming_event_date}
                onChange={(e) => setProfile({ ...profile, upcoming_event_date: e.target.value })}
                className="mt-1.5 w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          )}

          <button onClick={handleProfile} disabled={creating} className="btn-primary w-full h-12">
            {creating ? (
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