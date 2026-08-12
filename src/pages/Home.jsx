import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Flame, Mic, ChevronRight, Music2, Clock, ArrowRight, Target, Sparkles, Plus, AlertTriangle } from 'lucide-react';
import {
  todayDateStr, formatMinutes, formatDate, calculateStreak, priorityStyle,
} from '@/lib/practiceUtils';
import { getPersonalization, getUpcomingEvents, EVENT_META, daysUntil } from '@/lib/personalization';
import { loadPracticeData, buildTodayPlan } from '@/lib/adaptivePlan';

export default function Home() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [todayPlan, setTodayPlan] = useState(null);
  const [pieces, setPieces] = useState([]);
  const [goals, setGoals] = useState([]);
  const [reflections, setReflections] = useState([]);
  const [recordings, setRecordings] = useState([]);
  const [user, setUser] = useState(null);
  const [setupDismissed, setSetupDismissed] = useState(false);

  useEffect(() => {
    (async () => {
      const data = await loadPracticeData();
      setPieces(data.pieces);
      setGoals(data.goals);
      setReflections(data.reflections);
      setRecordings(data.recordings);
      setUser(data.profile);
      setTodayPlan(buildTodayPlan(data));
      setLoading(false);
    })();
  }, []);

  const streak = calculateStreak(reflections.map((r) => r.practice_date));
  const todayTasks = todayPlan?.remaining || [];
  const doneCount = todayPlan?.done?.length || 0;
  const totalMin = todayPlan?.totalMin || 0;
  const upcomingEvents = getUpcomingEvents(pieces, goals);
  const personalization = todayPlan?.personalization || getPersonalization(user, goals, pieces);

  if (loading) {
    return <LoadingScreen />;
  }

  const isEmpty = pieces.length === 0;
  const showSetup = isEmpty && !setupDismissed;

  return (
    <div className="space-y-6 pt-2 animate-in">
      <section>
        {showSetup ? (
          <div className="card p-6 bg-gradient-to-br from-primary/8 to-transparent">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-2xl">🎹</span>
              <h1 className="font-display text-2xl font-semibold">Let's Set Up Your Practice</h1>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Add your first piece to get started. Pianora will use your piece, goals, and practice preferences to create your personalized practice plan.
            </p>
            <Link to="/planner?action=addPiece" className="btn-primary w-full">
              <Plus className="w-4 h-4" /> Add Your First Piece
            </Link>
            <button
              onClick={() => setSetupDismissed(true)}
              className="w-full mt-2 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground transition"
            >
              Skip for now
            </button>
          </div>
        ) : isEmpty ? (
          <div className="card p-6 text-center bg-gradient-to-br from-primary/8 to-transparent">
            <span className="text-3xl">🎹</span>
            <h1 className="font-display text-xl font-semibold mt-2">No pieces yet</h1>
            <p className="text-sm text-muted-foreground mt-1 mb-4">
              Add a piece to generate your personalized practice plan.
            </p>
            <Link to="/planner?action=addPiece" className="btn-primary w-full">
              <Plus className="w-4 h-4" /> Add Your First Piece
            </Link>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">{greeting()}</p>
            <h1 className="font-display text-[28px] font-semibold leading-tight">
              Ready to make <span className="gradient-text">music</span>?
            </h1>
          </>
        )}
      </section>

      {/* Streak + quick stats — hidden for first-time users */}
      {!isEmpty && (
        <section className="grid grid-cols-3 gap-3">
          <StatTile icon={Flame} value={`${streak}`} label="day streak" tone="accent" />
          <StatTile icon={Clock} value={formatMinutes(totalMin)} label="today" tone="primary" />
          <StatTile icon={Mic} value={`${recordings.length}`} label="recordings" tone="muted" />
        </section>
      )}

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

      {/* Carry-over warning — only for today */}
      {todayPlan?.warning && (
        <div className="rounded-2xl border border-accent/30 bg-accent/10 p-3 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
          <p className="text-xs text-accent-foreground leading-snug">
            {todayPlan.warning === 'skipped'
              ? "You didn't practice during your last scheduled session. We've adjusted your practice plan and carried over important tasks to help you get back on track."
              : "You didn't finish all of your previous practice tasks. We've carried the remaining tasks into today's plan and adjusted the rest of your schedule."}
          </p>
        </div>
      )}

      {/* Event day message — shown instead of today's practice tasks */}
      {!isEmpty && todayPlan.isEvent && (
        <section className="card p-6 text-center bg-gradient-to-br from-primary/10 to-transparent">
          <span className="text-4xl">{todayPlan.eventMessage.emoji}</span>
          <h2 className="font-display text-xl font-semibold mt-2">{todayPlan.eventMessage.title}</h2>
          <p className="text-sm text-muted-foreground mt-2 leading-snug">{todayPlan.eventMessage.message}</p>
        </section>
      )}

      {/* Today's plan — hidden for first-time users (no pieces yet) */}
      {!isEmpty && !todayPlan.isEvent && (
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
                {doneCount > 0 ? "Nice — you've finished everything for today! 🎉" : 'No tasks scheduled. Plan something in the Planner.'}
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
      )}

      {/* Next event — single compact card, full management lives in the Planner */}
      {upcomingEvents.length > 0 && (() => {
        const e = upcomingEvents[0];
        const meta = EVENT_META[e.type] || { emoji: '🎯', label: e.type || 'Event' };
        const dl = daysUntil(e.date);
        return (
          <Link to="/planner" className="card p-4 flex items-center gap-4 active:scale-[0.98] transition bg-gradient-to-br from-accent/10 to-transparent">
            <span className="grid place-items-center w-12 h-12 rounded-2xl bg-accent/20 text-xl flex-shrink-0">
              {meta.emoji}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Next event</p>
              <p className="font-semibold text-sm truncate">{e.title}</p>
              <p className="text-xs text-muted-foreground truncate">
                {meta.label} · {formatDate(e.date, { month: 'short', day: 'numeric', year: 'numeric' })}
              </p>
            </div>
            {dl != null && dl >= 0 && (
              <span className="pill bg-accent/15 text-accent-foreground font-semibold whitespace-nowrap flex-shrink-0">
                {dl === 0 ? 'Today' : `${dl} days left`}
              </span>
            )}
          </Link>
        );
      })()}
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
      <span className="text-xs font-semibold text-muted-foreground whitespace-nowrap">{task.minutes ?? task.estimated_minutes}m</span>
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