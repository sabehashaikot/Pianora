import { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Check, Clock, Mic, StickyNote, ChevronLeft, Play, Pause, RotateCcw, Flag, Piano, X } from 'lucide-react';
import { todayDateStr, addDays, priorityStyle, formatDuration } from '@/lib/practiceUtils';
import ReflectionForm from '@/components/ReflectionForm';
import { EVENT_META } from '@/lib/personalization';
import { loadPracticeData, buildTodayPlan } from '@/lib/adaptivePlan';
import EventDayCard from '@/components/EventDayCard';
import PullToRefresh from '@/components/PullToRefresh';

export default function PracticeMode() {
  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const activeId = searchParams.get('task');
  const setActiveId = (id) => {
    if (id) setSearchParams({ task: id });
    else setSearchParams({}, { replace: true });
  };

  const load = async () => {
    const data = await loadPracticeData();
    setPlan(buildTodayPlan(data));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  if (loading) {
    return <div className="pt-20 flex justify-center"><div className="w-8 h-8 border-4 border-secondary border-t-primary rounded-full animate-spin" /></div>;
  }

  const items = plan?.items || [];
  const active = items.find((i) => i.key === activeId);

  if (active) {
    return <PracticeWorkspace task={active} onBack={() => setActiveId(null)} onChanged={load} navigate={navigate} />;
  }

  const remaining = plan?.remaining || [];
  const done = plan?.done || [];
  const totalMin = plan?.totalMin || 0;
  const hasPlan = plan?.hasPlan;
  const hasTasksToday = items.length > 0;
  const personalization = plan?.personalization;

  if (!hasPlan) {
    return (
      <div className="space-y-5 pt-2 animate-in">
        <div>
          <h1 className="font-display text-2xl font-semibold">Practice Mode</h1>
        </div>
        <div className="card p-7 text-center">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 grid place-items-center mx-auto mb-4">
            <Piano className="w-7 h-7 text-primary" />
          </div>
          <h2 className="font-display text-xl font-semibold">No practice tasks yet</h2>
          <p className="text-sm text-muted-foreground mt-2 max-w-sm mx-auto">
            Add your first piece to get started.
          </p>
          <button onClick={() => navigate('/planner')} className="btn-primary mt-6 w-full max-w-xs mx-auto">
            Go to Planner <ChevronLeft className="w-4 h-4 rotate-180" />
          </button>
        </div>
      </div>
    );
  }

  if (plan?.isEventDay) {
    return (
      <div className="space-y-5 pt-2 animate-in">
        <div>
          <h1 className="font-display text-2xl font-semibold">Practice Mode</h1>
          <p className="text-sm text-muted-foreground">Performance day</p>
        </div>
        <EventDayCard eventType={plan.eventType} />
      </div>
    );
  }

  return (
    <PullToRefresh onRefresh={load}>
    <div className="space-y-5 pt-2 animate-in">
      <div>
        <h1 className="font-display text-2xl font-semibold">Practice Mode</h1>
        <p className="text-sm text-muted-foreground">
          {remaining.length} task{remaining.length !== 1 ? 's' : ''} left · {formatDuration(totalMin * 60)} planned
        </p>
      </div>

      {personalization?.nearestEvent && (
        <div className="card p-4 bg-gradient-to-br from-primary/8 to-transparent">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg">{(EVENT_META[personalization.nearestEvent.type] || {}).emoji || '🎯'}</span>
            <p className="font-semibold text-sm text-primary">
              {personalization.nearestEvent.title} · {personalization.daysUntilEvent === 0 ? 'today' : `${personalization.daysUntilEvent} day${personalization.daysUntilEvent === 1 ? '' : 's'} left`}
            </p>
          </div>
          {personalization.phaseConfig && (
            <p className="text-xs text-muted-foreground leading-snug">{personalization.phaseConfig.note}</p>
          )}
        </div>
      )}

      {plan?.carryOverCount > 0 && (
        <div className="card p-4 flex items-start gap-3 bg-amber-50 border-amber-100">
          <span className="text-lg flex-shrink-0">⚠️</span>
          <p className="text-xs text-foreground/80 leading-snug">
            You didn't finish all of a previous session's practice. We've carried your remaining tasks into today's plan and adjusted the rest of your schedule.
          </p>
        </div>
      )}

      {!hasTasksToday && (
        <div className="card p-7 text-center">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 grid place-items-center mx-auto mb-3">
            <Piano className="w-7 h-7 text-primary" />
          </div>
          <p className="font-display text-lg font-semibold">No practice scheduled for today</p>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
            Enjoy a rest day, or head to the Planner to review your repertoire and upcoming events.
          </p>
          <button onClick={() => navigate('/planner')} className="btn-primary mt-5 w-full max-w-xs mx-auto">
            Go to Planner <ChevronLeft className="w-4 h-4 rotate-180" />
          </button>
        </div>
      )}

      {hasTasksToday && remaining.length === 0 && (
        <div className="card p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-emerald-100 grid place-items-center mx-auto mb-3">
            <Check className="w-7 h-7 text-emerald-600" />
          </div>
          <p className="font-display text-lg font-semibold">All done for today!</p>
          <p className="text-sm text-muted-foreground mt-1">Great work. Take a bow. 🎶</p>
          <button onClick={() => navigate('/recording')} className="btn-primary mt-4">
            <Mic className="w-4 h-4" /> Record a take
          </button>
        </div>
      )}

      <div className="space-y-2.5">
        {remaining.map((t) => (
          <button key={t.key} onClick={() => setActiveId(t.key)} className="card p-4 flex items-center gap-3 w-full text-left active:scale-[0.98] transition">
            <span className={`pill border ${priorityStyle[t.priority]}`}>{t.priority}</span>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm truncate">{t.title}</p>
              {t.piece_title && <p className="text-xs text-muted-foreground truncate">{t.piece_title}</p>}
              {t.focus && <p className="text-xs text-muted-foreground truncate">{t.focus}</p>}
              <p className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1"><Clock className="w-3 h-3" /> {t.minutes} min</p>
            </div>
            <ChevronLeft className="w-5 h-5 text-muted-foreground rotate-180" />
          </button>
        ))}
      </div>

      {done.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Completed</p>
          <div className="space-y-2">
            {done.map((t) => (
              <div key={t.key} className="card p-3.5 flex items-center gap-3 opacity-70">
                <span className="grid place-items-center w-6 h-6 rounded-full bg-emerald-100 text-emerald-600"><Check className="w-4 h-4" /></span>
                <p className="text-sm line-through flex-1 truncate">{t.title}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
    </PullToRefresh>
  );
}

function PracticeWorkspace({ task, onBack, onChanged, navigate }) {
  const targetSeconds = (task.minutes || 10) * 60;
  const [seconds, setSeconds] = useState(targetSeconds);
  const [running, setRunning] = useState(false);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const [showReflection, setShowReflection] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [showEndEarly, setShowEndEarly] = useState(false);
  const [completedTaskId, setCompletedTaskId] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (running) {
      timerRef.current = setInterval(() => {
        setSeconds((s) => {
          if (s <= 1) {
            clearInterval(timerRef.current);
            setRunning(false);
            setEnded(true);
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [running]);

  // Gentle two-note chime + haptic when the countdown reaches zero.
  useEffect(() => {
    if (!ended) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        const ctx = new Ctx();
        const note = (freq, t0, dur) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'sine';
          o.frequency.value = freq;
          g.gain.setValueAtTime(0, ctx.currentTime + t0);
          g.gain.linearRampToValueAtTime(0.16, ctx.currentTime + t0 + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t0 + dur);
          o.connect(g); g.connect(ctx.destination);
          o.start(ctx.currentTime + t0);
          o.stop(ctx.currentTime + t0 + dur);
        };
        note(440, 0, 0.9);
        note(659.25, 0.2, 1.1);
      }
    } catch {}
    if (navigator.vibrate) navigator.vibrate([150, 80, 150]);
  }, [ended]);

  const start = () => { setStarted(true); setRunning(true); };
  const restart = () => { setSeconds(targetSeconds); setEnded(false); setRunning(true); setStarted(true); };
  const extend = () => { setSeconds(300); setEnded(false); setRunning(true); setStarted(true); };

  const complete = async (isPartial) => {
    setCompleting(true);
    let taskId = null;
    // Carry-over tasks are incomplete tasks from a previous day — mark the
    // ORIGINAL task complete so it stops carrying forward, rather than
    // creating a duplicate for today.
    if (task.carryOverTaskId) {
      await base44.entities.PracticeTask.update(task.carryOverTaskId, {
        completed: !isPartial,
        completed_date: !isPartial ? new Date().toISOString() : null,
      });
      taskId = task.carryOverTaskId;
    } else if (task.persistedId) {
      await base44.entities.PracticeTask.update(task.persistedId, {
        completed: !isPartial,
        completed_date: !isPartial ? new Date().toISOString() : null,
      });
      taskId = task.persistedId;
    } else {
      const created = await base44.entities.PracticeTask.create({
        title: task.title,
        piece_id: task.piece_id || null,
        piece_title: task.piece_title || null,
        section_id: task.section_id || null,
        focus: task.focus || '',
        assigned_date: todayDateStr(),
        estimated_minutes: task.minutes || 10,
        priority: task.priority || 'medium',
        type: task.piece_id ? 'piece' : 'technique',
        completed: !isPartial,
        completed_date: !isPartial ? new Date().toISOString() : null,
      });
      taskId = created?.id || null;
    }
    if (task.section_id) {
      const sec = await base44.entities.Section.get(task.section_id).catch(() => null);
      if (sec) await base44.entities.Section.update(task.section_id, { times_practiced: (sec.times_practiced || 0) + 1 });
    }
    setCompletedTaskId(taskId);
    setCompleting(false);
    setShowEndEarly(false);
    setShowReflection(true);
  };

  if (showReflection) {
  const elapsedMinutes = Math.max(1, Math.round((targetSeconds - seconds) / 60));
  return (
    <div className="space-y-4 pt-2 animate-in">
      <ReflectionForm
        pieceTitle={task.piece_title || task.title}
        defaultMinutes={elapsedMinutes}
        onSubmit={async (data) => {
          await base44.entities.Reflection.create({
            ...data,
            session_minutes: elapsedMinutes,
            practice_date: todayDateStr(),
            piece_id: task.piece_id,
            piece_title: task.piece_title,
          });
            // Adapt the practiced item's priority from the reflection so the
            // adaptive planner visibly responds to the student's progress.
            // Repertoire sections update the Section entity; manual tasks
            // (scales, arpeggios, etc.) update the PracticeTask itself.
            const stepUp = (p) => (p === 'low' ? 'medium' : p === 'medium' ? 'high' : 'high');
            const stepDown = (p) => (p === 'high' ? 'medium' : p === 'medium' ? 'low' : 'low');
            if (task.section_id && data.difficulty) {
              try {
                const sec = await base44.entities.Section.get(task.section_id);
                if (sec) {
                  let priority = sec.priority || 'medium';
                  let needsMore = !!sec.needs_more_practice;
                  let reviewInterval = sec.review_interval || 0;
                  let nextReviewDate = sec.next_review_date || null;
                  // Today's reflection directly sets the section's priority for
                  // its required next-day review — Needs Work → High, Comfortable
                  // → Medium, Easy → Low — so tomorrow's review always reflects
                  // today's feedback. The interval/next_review_date control the
                  // spacing AFTER that next-day review.
                  if (data.difficulty === 'needs_work') {
                    priority = 'high';
                    needsMore = true;
                    reviewInterval = 1;
                    nextReviewDate = addDays(todayDateStr(), 1);
                  } else if (data.difficulty === 'easy') {
                    priority = 'low';
                    needsMore = false;
                    reviewInterval = reviewInterval <= 1 ? 2 : Math.min(reviewInterval * 2, 21);
                    nextReviewDate = addDays(todayDateStr(), reviewInterval);
                  } else {
                    // comfortable → medium priority, moderate spacing
                    priority = 'medium';
                    reviewInterval = Math.min(Math.max(reviewInterval || 2, 2), 3);
                    nextReviewDate = addDays(todayDateStr(), reviewInterval);
                  }
                  await base44.entities.Section.update(task.section_id, {
                    priority,
                    needs_more_practice: needsMore,
                    review_interval: reviewInterval,
                    next_review_date: nextReviewDate,
                  });
                }
              } catch {}
            } else if (!task.section_id && data.difficulty && completedTaskId) {
              // Manual task: update the PracticeTask's priority directly.
              try {
                const taskRecord = await base44.entities.PracticeTask.get(completedTaskId);
                if (taskRecord) {
                  let priority = taskRecord.priority || 'medium';
                  if (data.difficulty === 'needs_work') {
                    priority = stepUp(priority);
                  } else if (data.difficulty === 'easy') {
                    priority = stepDown(priority);
                  }
                  // comfortable → no priority change
                  await base44.entities.PracticeTask.update(completedTaskId, { priority });
                }
              } catch {}
            }
            setCompletedTaskId(null);
            setShowReflection(false);
            onBack();
            onChanged();
          }}
          onCancel={() => { setShowReflection(false); onBack(); onChanged(); }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5 pt-2 animate-in">
      <button onClick={onBack} className="flex items-center gap-1 text-sm font-semibold text-muted-foreground">
        <ChevronLeft className="w-4 h-4" /> Back to plan
      </button>

      <div className="card p-5 bg-gradient-to-br from-primary/5 to-transparent">
        <div className="flex items-center gap-2 mb-2">
          <span className={`pill border ${priorityStyle[task.priority]}`}>{task.priority}</span>
          <span className="pill bg-secondary text-secondary-foreground capitalize">{task.type}</span>
        </div>
        <h2 className="font-display text-xl font-semibold leading-tight">{task.title}</h2>
        {task.piece_title && <p className="text-xs text-muted-foreground mt-0.5">{task.piece_title}</p>}
        {task.focus && <p className="text-sm text-muted-foreground mt-1">{task.focus}</p>}
      </div>

      {/* Countdown timer — practice-only controls while running */}
      <div className="card p-6 text-center">
        <div className={`font-display text-5xl font-semibold tabular-nums ${ended ? 'text-primary' : ''}`}>{formatDuration(seconds)}</div>
        <p className="text-xs text-muted-foreground mt-1">
          {ended ? "Time's up — nice work! 🎉" : `of ${task.minutes} min target`}
        </p>
        <div className="flex items-center justify-center gap-3 mt-5 flex-wrap">
          {!running && !ended && (
            <button onClick={start} className="btn-primary px-6">
              <Play className="w-4 h-4" /> {started ? 'Resume' : 'Start'}
            </button>
          )}
          {running && (
            <button onClick={() => setRunning(false)} className="btn-primary px-6">
              <Pause className="w-4 h-4" /> Pause
            </button>
          )}
          {started && !ended && (
            <button onClick={restart} className="btn-ghost">
              <RotateCcw className="w-4 h-4" /> Restart
            </button>
          )}
          {started && !ended && (
            <button onClick={() => setShowEndEarly(true)} className="btn-ghost">
              End early
            </button>
          )}
        </div>
      </div>

      {/* Completion prompt when the countdown ends */}
      {ended && (
        <div className="card p-6 text-center space-y-4 animate-in">
          <div className="w-14 h-14 rounded-full bg-emerald-100 grid place-items-center mx-auto">
            <Check className="w-7 h-7 text-emerald-600" />
          </div>
          <div>
            <p className="font-display text-lg font-semibold">Did you finish this practice task?</p>
            <p className="text-sm text-muted-foreground mt-1">Mark it complete to reflect and update your plan, or keep practicing.</p>
          </div>
          <div className="flex flex-col gap-2.5">
            <button onClick={() => complete(false)} disabled={completing} className="btn-primary w-full py-3.5">
              <Check className="w-5 h-5" /> {completing ? 'Saving…' : 'Mark complete'}
            </button>
            <button onClick={extend} className="btn-ghost w-full py-3">
              <Play className="w-4 h-4" /> Continue practicing (+5 min)
            </button>
          </div>
        </div>
      )}

      {/* Focus + quick actions — only when not actively running */}
      {!running && !ended && (
        <>
          {task.focus && (
            <div className="card p-4">
              <div className="flex items-center gap-2 mb-2">
                <StickyNote className="w-4 h-4 text-accent" />
                <h3 className="font-semibold text-sm">Focus for this session</h3>
              </div>
              <p className="text-sm text-foreground/80">{task.focus}</p>
            </div>
          )}
          <button onClick={() => navigate(`/recording?task=${task.persistedId || task.key}`)} className="card p-4 flex items-center gap-3 active:scale-[0.98] transition w-full">
            <span className="grid place-items-center w-11 h-11 rounded-xl bg-primary/10 flex-shrink-0">
              <Mic className="w-5 h-5 text-primary" />
            </span>
            <div className="flex-1 text-left">
              <p className="text-sm font-semibold">Record a take</p>
              <p className="text-xs text-muted-foreground">Capture your playing and get instant feedback</p>
            </div>
            <ChevronLeft className="w-5 h-5 text-muted-foreground rotate-180" />
          </button>
        </>
      )}

      {/* End early options */}
      {showEndEarly && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-4" onClick={() => setShowEndEarly(false)}>
          <div className="w-full max-w-sm bg-card rounded-t-3xl sm:rounded-3xl p-5 space-y-3 animate-in" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">End session early?</h3>
              <button onClick={() => setShowEndEarly(false)} className="p-1.5 rounded-full hover:bg-secondary"><X className="w-5 h-5" /></button>
            </div>
            <p className="text-sm text-muted-foreground">How would you like to record this practice session?</p>
            <button onClick={() => complete(false)} disabled={completing} className="btn-primary w-full">
              <Check className="w-4 h-4" /> Mark complete
            </button>
            <button onClick={() => complete(true)} disabled={completing} className="btn-ghost w-full">
              <Clock className="w-4 h-4" /> Partially complete
            </button>
            <button onClick={() => { setShowEndEarly(false); onBack(); }} className="btn-ghost w-full text-muted-foreground">
              Cancel practice
            </button>
          </div>
        </div>
      )}
    </div>
  );
}