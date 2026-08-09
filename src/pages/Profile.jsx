import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Flame, Clock, Trophy, Mic, Music2, ChevronRight, BookOpen, LogOut, Pencil, Settings } from 'lucide-react';
import PracticeProfileCard from '@/components/PracticeProfileCard';
import { BarChart, Bar, XAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { calculateStreak, formatMinutes, formatDate, relativeDay, statusStyle, statusLabels } from '@/lib/practiceUtils';
import { mergeWithCachedProfile } from '@/lib/profileCache';
import { Image } from '@/components/ui/image';
import EditProfileModal from '@/components/profile/EditProfileModal';
import AccountSettingsModal from '@/components/profile/AccountSettingsModal';
import { getUpcomingEvents, EVENT_META, daysUntil } from '@/lib/personalization';

export default function Profile() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [pieces, setPieces] = useState([]);
  const [recordings, setRecordings] = useState([]);
  const [reflections, setReflections] = useState([]);
  const [goals, setGoals] = useState([]);

  useEffect(() => {
    (async () => {
      const { me } = base44.auth;
      let user;
      try { user = await me(); } catch { user = null; }
      user = mergeWithCachedProfile(user);
      setUser(user);
      const [p, recs, refs, g] = await Promise.all([
        base44.entities.Piece.list(),
        base44.entities.Recording.list('-recorded_date', 50),
        base44.entities.Reflection.list('-practice_date', 50),
        base44.entities.Goal.list('target_date'),
      ]);
      setPieces(p || []);
      setRecordings(recs || []);
      setReflections(refs || []);
      setGoals(g || []);
      setLoading(false);
    })();
  }, []);

  const [user, setUser] = useState(null);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showAccountSettings, setShowAccountSettings] = useState(false);

  const handleLogout = () => { base44.auth.logout('/login'); };

  if (loading) {
    return <div className="pt-20 flex justify-center"><div className="w-8 h-8 border-4 border-secondary border-t-primary rounded-full animate-spin" /></div>;
  }

  const streak = calculateStreak(reflections.map((r) => r.practice_date));
  const totalMin = reflections.reduce((s, r) => s + (r.session_minutes || 0), 0);
  const upcomingEvents = getUpcomingEvents(pieces, goals);
  const weekData = buildWeek(reflections);

  return (
    <div className="space-y-6 pt-2 animate-in">
      {/* Header */}
      <div className="card p-5 text-center bg-gradient-to-br from-primary/8 to-transparent relative">
        <button
          onClick={() => setShowEditProfile(true)}
          className="absolute top-4 right-4 p-2 rounded-full bg-secondary/80 hover:bg-secondary text-primary active:scale-95 transition"
          aria-label="Edit profile"
        >
          <Pencil className="w-4 h-4" />
        </button>
        {user?.avatar_url ? (
          <Image src={user.avatar_url} alt="Avatar" className="w-20 h-20 rounded-full overflow-hidden mx-auto shadow-lg shadow-primary/30" fittingType="fill" />
        ) : (
          <div className="grid place-items-center w-20 h-20 rounded-full bg-gradient-to-br from-primary to-[hsl(320,40%,45%)] text-white text-3xl font-display font-bold mx-auto shadow-lg shadow-primary/30">
            {(user?.username || user?.full_name || 'S').charAt(0).toUpperCase()}
          </div>
        )}
        <h1 className="font-display text-xl font-semibold mt-3">{user?.username || user?.full_name || 'Student'}</h1>
        <p className="text-xs text-muted-foreground">{user?.email || ''}</p>
        <span className="pill bg-accent/15 text-accent-foreground mt-2">Piano Student</span>
      </div>

      {/* Practice profile */}
      <PracticeProfileCard user={user} onUpdated={setUser} />

      {/* Quick stats */}
      <div className="grid grid-cols-4 gap-2">
        <MiniStat icon={Flame} value={streak} label="streak" tone="accent" />
        <MiniStat icon={Clock} value={formatMinutes(totalMin)} label="time" tone="primary" />
        <MiniStat icon={Mic} value={recordings.length} label="takes" tone="violet" />
        <MiniStat icon={Trophy} value={upcomingEvents.length} label="events" tone="muted" />
      </div>

      {/* Week chart */}
      <section className="card p-5">
        <h2 className="font-semibold text-sm mb-3">Practice this week</h2>
        <div className="h-28">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip cursor={{ fill: 'hsl(var(--muted))' }} contentStyle={{ borderRadius: 12, border: 'none', fontSize: 12 }} formatter={(v) => [`${v} min`, '']} />
              <Bar dataKey="minutes" radius={[6, 6, 0, 0]} fill="hsl(var(--primary))" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Current pieces */}
      <section>
        <h2 className="font-display text-lg font-semibold mb-3">Repertoire</h2>
        <div className="space-y-2">
          {pieces.map((p) => (
            <div key={p.id} className="card p-3.5 flex items-center gap-3">
              <span className="grid place-items-center w-10 h-10 rounded-xl bg-secondary text-primary">
                <Music2 className="w-5 h-5" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">{p.title}</p>
                <p className="text-xs text-muted-foreground truncate">{p.composer || '—'}{p.key_signature ? ` · ${p.key_signature}` : ''}</p>
              </div>
              <span className={`pill ${statusStyle[p.status]}`}>{statusLabels[p.status]}</span>
            </div>
          ))}
          {pieces.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No pieces yet.</p>}
        </div>
      </section>

      {/* Events */}
      <section>
        <h2 className="font-display text-lg font-semibold mb-3">Events</h2>
        <div className="space-y-2">
          {upcomingEvents.map((e, i) => {
            const meta = EVENT_META[e.type] || { emoji: '🎯', label: e.type || 'Event' };
            const dl = daysUntil(e.date);
            return (
              <div key={i} className="card p-4 flex items-center gap-3">
                <span className="grid place-items-center w-10 h-10 rounded-xl bg-amber-100 text-amber-700 text-lg">
                  {meta.emoji}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{e.title}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {meta.label} · {formatDate(e.date, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
                {dl != null && dl >= 0 && (
                  <span className="pill bg-amber-50 text-amber-700 border border-amber-100">
                    {dl === 0 ? 'Today' : `in ${dl}d`}
                  </span>
                )}
              </div>
            );
          })}
          {upcomingEvents.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No upcoming events.</p>}
        </div>
      </section>

      {/* Recent reflections */}
      <section>
        <h2 className="font-display text-lg font-semibold mb-3">Recent reflections</h2>
        <div className="space-y-2">
          {reflections.slice(0, 3).map((r) => (
            <div key={r.id} className="card p-3.5">
              <p className="text-xs text-muted-foreground mb-1">{relativeDay(r.practice_date)}{r.piece_title ? ` · ${r.piece_title}` : ''}</p>
              {r.improved_part && <p className="text-sm"><span className="text-emerald-600 font-semibold">↑</span> {r.improved_part}</p>}
              {r.focus_next && <p className="text-sm"><span className="text-primary font-semibold">→</span> {r.focus_next}</p>}
            </div>
          ))}
          {reflections.length === 0 && (
            <div className="card p-6 text-center">
              <BookOpen className="w-8 h-8 mx-auto text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground mt-2">No reflections yet.</p>
            </div>
          )}
        </div>
      </section>

      <button onClick={() => navigate('/progress')} className="btn-ghost w-full">
        View full progress dashboard <ChevronRight className="w-4 h-4" />
      </button>

      {/* Account */}
      <section className="space-y-2">
        <h2 className="font-display text-lg font-semibold">Account</h2>
        <button onClick={() => setShowAccountSettings(true)} className="card w-full p-4 flex items-center gap-3 text-left">
          <span className="grid place-items-center w-10 h-10 rounded-xl bg-secondary text-primary">
            <Settings className="w-5 h-5" />
          </span>
          <div className="flex-1">
            <p className="font-semibold text-sm">Account settings</p>
            <p className="text-xs text-muted-foreground">Email, password, and account controls</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </button>
        <button onClick={handleLogout} className="card w-full p-4 flex items-center gap-3 text-left">
          <span className="grid place-items-center w-10 h-10 rounded-xl bg-secondary text-primary">
            <LogOut className="w-5 h-5" />
          </span>
          <div className="flex-1">
            <p className="font-semibold text-sm">Log out</p>
            <p className="text-xs text-muted-foreground">Sign out of your account on this device</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </button>
      </section>

      {showEditProfile && (
        <EditProfileModal user={user} onClose={() => setShowEditProfile(false)} onSaved={(u) => { setUser(u); setShowEditProfile(false); }} />
      )}
      {showAccountSettings && (
        <AccountSettingsModal user={user} onClose={() => setShowAccountSettings(false)} onDeleted={() => base44.auth.logout('/login')} />
      )}
    </div>
  );
}

function MiniStat({ icon: Icon, value, label, tone }) {
  const tones = {
    accent: 'text-accent',
    primary: 'text-primary',
    violet: 'text-violet-600',
    muted: 'text-muted-foreground',
  };
  return (
    <div className="card p-2.5 text-center">
      <Icon className={`w-4 h-4 mx-auto ${tones[tone]}`} />
      <div className="font-display text-base font-bold mt-1 leading-none">{value}</div>
      <p className="text-[10px] text-muted-foreground mt-1">{label}</p>
    </div>
  );
}

function buildWeek(reflections) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    const minutes = reflections.filter((r) => r.practice_date === key).reduce((s, r) => s + (r.session_minutes || 0), 0);
    out.push({ day: days[d.getDay()], minutes });
  }
  return out;
}