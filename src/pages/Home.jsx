import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Flame, Mic, ChevronRight, CalendarHeart, Music2, Clock, TrendingUp, ArrowRight, Target, Sparkles } from 'lucide-react';
import {
  todayDateStr, formatMinutes, formatDate, calculateStreak, priorityStyle, statusStyle, statusLabels,
} from '@/lib/practiceUtils';
import { mergeWithCachedProfile } from '@/lib/profileCache';
import { getPersonalization, getUpcomingEvents, EVENT_META, daysUntil } from '@/lib/personalization';

export default function Home() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState([]);
  const [pieces, setPieces] = useState([]);
  const [goals, setGoals] = useState([]);
  const [reflections, setReflections] = useState([]);
  const [recordings, setRecordings] = useState([]);
  const [user, setUser] = useState(null);

  useEffect(() => {
    (async () => {
      const today = todayDateStr();
      const [t, p, g, r, recs] = await Promise.all([
        base44.entities.PracticeTask.filter({ assigned_date: today }, '-priority'),
        base44.entities.Piece.list('-created_date', 50),
        base44.entities.Goal.filter({ status: 'active' }, 'target_date'),
        base44.entities.Reflection.list('-practice_date', 100),
        base44.entities.Recording.list('-recorded_date', 100),
      ]);
      setTasks(t || []);
      setPieces(p || []);
      setGoals(g || []);
      setReflections(r || []);
      setRecordings(recs || []);
      try { setUser(mergeWithCachedProfile(await base44.auth.me())); } catch { setUser(null); }
      setLoading(false);
    })();
  }, []);

  const streak = calculateStreak(reflections.map((r) => r.practice_date));
  const todayTasks = (tasks || []).filter((t) => !t.completed);
  const doneCount = (tasks || []).filter((t) => t.completed).length;
  const totalMin = (tasks || []).reduce((s, t) => s + (t.estimated_minutes || 0), 0);
  const upcomingEvents = getUpcomingEvents(pieces, goals);
  const personalization = getPersonalization(user, goals, pieces);

  if (loading) {
    return <LoadingScreen />;
  }

  const isEmpty = pieces.length === 0 && tasks.length === 0 && reflections.length === 0 && recordings.length === 0 && goals.length === 0;

  return (
    <div className="space-y-6 pt-2 animate-in">
      <section>
        {isEmpty ? (
          <>
            <p className="text-sm text-muted-foreground">{formatDate(todayDateStr(), { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            <h1 className="font-display text-[28px] font-semibold leading-tight">
              Welcome to <span className="gradient-text">Cadence</span>!
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {(user?.username || user?.full_name) ? `${(user?.username || user?.full_name).split(' ')[0]}, your` : 'Your'} practice companion is ready. Add your first piece in the Planner to get started.
            </p>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">{greeting()}</p>
            <h1 className="font-display text-[28px] font-semibold leading-tight">
              Ready to make <span className="gradient-text">music</span>?
            </h1>
          </>
        )}
      </section>

      {/* Streak + quick stats */}
      <section className="grid grid-cols-3 gap-3">
        <StatTile icon={Flame} value={`${streak}`} label="day streak" tone="accent" />
        <StatTile icon={Clock} value={formatMinutes(totalMin)} label="today" tone="primary" />
        <StatTile icon={Mic} value={`${recordings.length}`} label="recordings" tone="muted" />
      </section>

      {/* Personalized goal insight */}
      {!isEmpty && (
        <section className="rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/8 to-transparent p-4 space-y-2">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" />
            <h2 className="font-display font-semibold text-primary text-sm">{personalization.headline}</h2>
          </div>
          <p className="text-xs text-muted-foreground leading-snug">
            Emphasizing {personalization.emphasis}.
            {personalization.nearestEvent && (
              <> {" "} Your <span className="font-semibold text-foreground">{personalization.nearestEvent.title}</span> is {personalization.daysUntilEvent > 0 ? `in ${personalization.daysUntilEvent} day${personalization.daysUntilEvent === 1 ? "" : "s"}` : "today"}.</>
            )}
          </p>
          {personalization.tips[0] && (
            <div className="flex items-start gap-2 text-xs">
              <Sparkles className="w-3 h-3 text-accent flex-shrink-0 mt-0.5" />
              <p className="text-foreground/80 leading-snug">{personalization.tips[0]}</p>
            </div>
          )}
        </section>
      )}

      {/* Quick record — only once the user has pieces to play */}
      {!isEmpty && (
        <button
          onClick={() => navigate('/recording')}
          className="w-full card p-4 flex items-center gap-4 active:scale-[0.98] transition text-left"
        >
          <span className="grid place-items-center w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-[hsl(320,40%,45%)] text-white shadow-lg shadow-primary/30">
            <Mic className="w-6 h-6" />
          </span>
          <div className="flex-1">
            <p className="font-semibold text-sm">Quick record</p>
            <p className="text-xs text-muted-foreground">Capture a take and get instant feedback</p>
          </div>
          <ChevronRight className="w-5 h-5 text-muted-foreground" />
        </button>
      )}

      {/* Today's plan */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-xl font-semibold">Today's Practice</h2>
          <Link to="/practice" className="text-xs font-semibold text-primary flex items-center gap-0.5">
            Start <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        {todayTasks.length === 0 ? (
          <div className="card p-6 text-center">
            <Music2 className="w-8 h-8 mx-auto text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground mt-2">
              {doneCount > 0 ? "Nice — you've finished everything for today! 🎉" : isEmpty ? 'No tasks scheduled for today. Enjoy a free practice day! 🎵' : 'No tasks scheduled. Plan something in the Planner.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {todayTasks.slice(0, 4).map((t) => (
              <TaskRow key={t.id} task={t} />
            ))}
          </div>
        )}
      </section>

      {/* Current pieces */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-xl font-semibold">Current Pieces</h2>
          <Link to="/planner" className="text-xs font-semibold text-primary">All →</Link>
        </div>
        <div className="space-y-2.5">
          {(pieces || []).slice(0, 3).map((p) => (
            <Link key={p.id} to="/planner" className="card p-3.5 flex items-center gap-3 active:scale-[0.98] transition">
              <span className="grid place-items-center w-11 h-11 rounded-xl bg-secondary text-primary">
                <Music2 className="w-5 h-5" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">{p.title}</p>
                <p className="text-xs text-muted-foreground truncate">{p.composer || 'Unknown composer'}</p>
              </div>
              <span className={`pill ${statusStyle[p.status]}`}>{statusLabels[p.status]}</span>
            </Link>
          ))}
          {pieces.length === 0 && (
            <div className="card p-6 text-center">
              <Music2 className="w-8 h-8 mx-auto text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground mt-2">No pieces yet. Add your first piece in the Planner →</p>
            </div>
          )}
        </div>
      </section>

      {/* Upcoming events with countdown */}
      {upcomingEvents.length > 0 && (
        <section>
          <h2 className="font-display text-xl font-semibold mb-3">Upcoming Events</h2>
          <div className="space-y-2.5">
            {upcomingEvents.slice(0, 3).map((e, i) => {
              const meta = EVENT_META[e.type] || { emoji: '🎯', label: e.type || 'Event' };
              const dl = daysUntil(e.date);
              return (
                <div key={i} className="card p-4 flex items-center gap-3 bg-gradient-to-br from-accent/10 to-transparent">
                  <span className="grid place-items-center w-12 h-12 rounded-2xl bg-accent/20 text-xl">
                    {meta.emoji}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{e.title}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {meta.label} · {formatDate(e.date, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                  {dl != null && dl >= 0 && (
                    <span className="pill bg-accent/15 text-accent-foreground font-semibold whitespace-nowrap">
                      {dl === 0 ? 'Today' : `${dl}d left`}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function StatTile({ icon: Icon, value, label, tone }) {
  const tones = {
    accent: 'bg-accent/15 text-accent-foreground',
    primary: 'bg-primary/10 text-primary',
    muted: 'bg-secondary text-secondary-foreground',
  };
  return (
    <div className="card p-3.5 text-center">
      <span className={`grid place-items-center w-9 h-9 rounded-xl mx-auto mb-1.5 ${tones[tone]}`}>
        <Icon className={`w-[18px] h-[18px] ${tone === 'accent' ? 'text-accent' : tone === 'primary' ? 'text-primary' : 'text-muted-foreground'}`} />
      </span>
      <div className="font-display text-xl font-semibold leading-none">{value}</div>
      <p className="text-[11px] text-muted-foreground mt-1">{label}</p>
    </div>
  );
}

function TaskRow({ task }) {
  return (
    <div className="card p-3.5 flex items-center gap-3">
      <span className={`pill border ${priorityStyle[task.priority]}`}>{task.priority}</span>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm truncate">{task.title}</p>
        {task.focus && <p className="text-xs text-muted-foreground truncate">Focus: {task.focus}</p>}
      </div>
      <span className="text-xs font-semibold text-muted-foreground whitespace-nowrap">{task.estimated_minutes}m</span>
    </div>
  );
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function LoadingScreen() {
  return (
    <div className="pt-20 flex justify-center">
      <div className="w-8 h-8 border-4 border-secondary border-t-primary rounded-full animate-spin" />
    </div>
  );
}