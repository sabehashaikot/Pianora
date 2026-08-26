import { useNavigate } from "react-router-dom";
import { safeReturnTo } from "@/lib/authReturnTo";
import Logo from "@/components/Logo";

export default function Welcome() {
  const navigate = useNavigate();
  const returnTo = safeReturnTo();
  const qs = returnTo !== "/" ? "?returnTo=" + encodeURIComponent(returnTo) : "";

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-5 py-10" style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <p className="text-sm font-medium mb-8 text-muted-foreground">1. Welcome</p>
      <div className="w-full max-w-sm bg-card border border-border rounded-[28px] p-8 flex flex-col items-center text-center shadow-[0_2px_20px_-8px_rgba(91,62,140,0.18)]">
        <Logo size="xl" className="mb-6" />
        <h1 className="font-display text-2xl font-semibold text-foreground mb-8">Welcome to Pianora</h1>
        <div className="w-full space-y-3">
          <button
            onClick={() => navigate("/login" + qs)}
            className="w-full h-12 rounded-full bg-primary text-primary-foreground text-sm font-semibold shadow-lg shadow-primary/25 transition active:scale-[0.98]"
          >
            Sign in
          </button>
          <button
            onClick={() => navigate("/register" + qs)}
            className="w-full h-12 rounded-full border border-border bg-transparent text-foreground text-sm font-semibold hover:bg-secondary/50 transition active:scale-[0.98]"
          >
            Create account
          </button>
        </div>
      </div>
    </div>
  );
}