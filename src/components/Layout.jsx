import { useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Home, CalendarDays, Music2, BarChart3, Heart, UserCircle2 } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';

const sideNavItems = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/planner', label: 'Planner', icon: CalendarDays },
  { to: '/progress', label: 'Progress', icon: BarChart3 },
  { to: '/community', label: 'Community', icon: Heart },
];

export default function Layout() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const firstName = (user?.username || user?.full_name || 'Student').split(' ')[0];

  // Safety gate: any authenticated user who hasn't completed or skipped
  // onboarding (new registrations, Google sign-ins, existing users) is sent
  // through the tour once. The flag is set on the User entity by the
  // Onboarding page, so this stops triggering after completion.
  useEffect(() => {
    if (user && !user.onboarding_completed) {
      navigate('/onboarding', { replace: true });
    }
  }, [user, navigate]);

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-md min-h-screen flex flex-col relative">
        <header className="sticky top-0 z-30 backdrop-blur-xl bg-background/80 border-b border-border/50">
          <div className="flex items-center justify-between px-5 py-3.5">
            <button onClick={() => navigate('/')} className="flex items-center gap-2.5">
              <span className="grid place-items-center w-9 h-9 rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/30">
                <Music2 className="w-5 h-5" />
              </span>
              <span className="font-display text-xl font-semibold tracking-tight">Pianora</span>
            </button>
            <button
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2 rounded-full bg-secondary pl-1 pr-3 py-1 active:scale-95 transition"
            >
              <span className="grid place-items-center w-7 h-7 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                {firstName.charAt(0).toUpperCase()}
              </span>
              <span className="text-sm font-semibold text-secondary-foreground max-w-[80px] truncate">{firstName}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 pb-32">
          <Outlet />
        </main>

        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 px-4 pb-4">
          <div className="relative flex items-center justify-between gap-1 rounded-3xl border border-border/60 bg-card/90 backdrop-blur-xl shadow-[0_-4px_30px_-10px_rgba(91,62,140,0.25)] px-2 pt-2 pb-2">
            {sideNavItems.slice(0, 2).map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1 flex-1 transition ${
                    isActive ? 'text-primary' : 'text-muted-foreground'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={`grid place-items-center w-9 h-7 rounded-xl transition ${isActive ? 'bg-primary/10' : ''}`}>
                      <Icon className="w-[18px] h-[18px]" />
                    </span>
                    <span className="text-[10px] font-semibold">{label}</span>
                  </>
                )}
              </NavLink>
            ))}

            {/* Spacer that reserves room for the elevated Practice button */}
            <div className="flex-1 h-14" aria-hidden />

            {sideNavItems.slice(2).map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1 flex-1 transition ${
                    isActive ? 'text-primary' : 'text-muted-foreground'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={`grid place-items-center w-9 h-7 rounded-xl transition ${isActive ? 'bg-primary/10' : ''}`}>
                      <Icon className="w-[18px] h-[18px]" />
                    </span>
                    <span className="text-[10px] font-semibold">{label}</span>
                  </>
                )}
              </NavLink>
            ))}

            {/* Practice — primary action, elevated above the bar as a filled circle */}
            <NavLink
              to="/practice"
              aria-label="Practice"
              className="absolute left-1/2 -translate-x-1/2 -top-5 flex flex-col items-center"
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`grid place-items-center w-14 h-14 rounded-full shadow-lg shadow-primary/40 ring-4 ring-card transition active:scale-95 ${
                      isActive
                        ? 'bg-gradient-to-br from-primary to-[hsl(320,40%,45%)] text-primary-foreground'
                        : 'bg-gradient-to-br from-primary to-[hsl(320,40%,45%)] text-primary-foreground'
                    }`}
                  >
                    <Music2 className="w-6 h-6" />
                  </span>
                  <span className="text-[10px] font-bold text-primary mt-1">Practice</span>
                </>
              )}
            </NavLink>
          </div>
        </nav>
      </div>
    </div>
  );
}