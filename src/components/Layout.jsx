import { useRef, useEffect } from 'react';
import { NavLink, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { Home, CalendarDays, Music2, BarChart3, Heart, UserCircle2, ChevronLeft } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import Logo from '@/components/Logo';
import AnimatedOutlet from '@/components/AnimatedOutlet';
import { Image } from '@/components/ui/image';

const ROOT_PATHS = ['/', '/planner', '/progress', '/community', '/profile', '/practice'];
const ROOT_TITLES = {
  '/planner': 'Planner',
  '/progress': 'Progress',
  '/community': 'Community Corner',
  '/profile': 'Profile',
  '/practice': 'Practice Mode',
};

const sideNavItems = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/planner', label: 'Planner', icon: CalendarDays },
  { to: '/progress', label: 'Progress', icon: BarChart3 },
  { to: '/community', label: 'Community', icon: Heart },
];

export default function Layout() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const firstName = (user?.username || user?.full_name || 'Student').split(' ')[0];
  const isHome = location.pathname === '/';
  const isRoot = ROOT_PATHS.includes(location.pathname);
  const hideHeader = location.pathname === '/practice' && searchParams.has('task');

  // Remember the last full URL (pathname + search) for each tab so that
  // switching back to a tab restores its previous route — including modals
  // and query-param state — instead of resetting to the base path.
  const lastTabUrl = useRef({});
  useEffect(() => {
    if (ROOT_PATHS.includes(location.pathname)) {
      lastTabUrl.current[location.pathname] = location.pathname + location.search;
    }
  }, [location.pathname, location.search]);

  // Tapping the already-active tab resets to its base route (clearing modals
  // / params). Switching to a different tab restores its last remembered route
  // so the user returns to where they left off.
  const handleTabClick = (e, to) => {
    e.preventDefault();
    if (location.pathname === to) {
      navigate(to, { replace: true });
    } else {
      navigate(lastTabUrl.current[to] || to);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-md min-h-screen flex flex-col relative">
        {!hideHeader && (
        <header className="sticky top-0 z-30 backdrop-blur-xl bg-background/80 border-b border-border/50" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
          <div className="flex items-center justify-between px-5 py-2">
            {isHome ? (
              <button onClick={() => navigate('/')} className="flex items-center">
                <Logo size="sm-md" />
              </button>
            ) : isRoot ? (
              <h1 className="font-display text-lg font-semibold text-foreground">{ROOT_TITLES[location.pathname]}</h1>
            ) : (
              <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-1 text-sm font-semibold text-muted-foreground active:scale-95 transition"
                aria-label="Go back"
              >
                <ChevronLeft className="w-5 h-5" />
                Back
              </button>
            )}
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate('/profile')}
                className="flex items-center gap-2 rounded-full bg-secondary pl-1 pr-3 py-1 active:scale-95 transition"
              >
              {user?.avatar_url ? (
                <Image src={user.avatar_url} alt="" className="w-7 h-7 rounded-full overflow-hidden" fittingType="fill" />
              ) : (
                <span className="grid place-items-center w-7 h-7 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                  {firstName.charAt(0).toUpperCase()}
                </span>
              )}
              <span className="text-sm font-semibold text-secondary-foreground max-w-[80px] truncate">{firstName}</span>
            </button>
            </div>
          </div>
        </header>
        )}

        <main className="flex-1 px-4 pb-32">
          <AnimatedOutlet />
        </main>

        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 px-4" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)' }}>
          <div className="relative flex items-center justify-between gap-1 rounded-3xl border border-border/60 bg-card/90 backdrop-blur-xl shadow-[0_-4px_30px_-10px_rgba(91,62,140,0.25)] px-2 pt-2 pb-2">
            {sideNavItems.slice(0, 2).map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={(e) => handleTabClick(e, to)}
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
                onClick={(e) => handleTabClick(e, to)}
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
              onClick={(e) => handleTabClick(e, '/practice')}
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