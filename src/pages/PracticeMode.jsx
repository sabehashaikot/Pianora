import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Check, Clock, Mic, StickyNote, ChevronLeft, Play, Pause, RotateCcw, Flag, Piano } from 'lucide-react';
import { todayDateStr, priorityStyle, formatDuration } from '@/lib/practiceUtils';
import ReflectionForm from '@/components/ReflectionForm';
import { EVENT_META } from '@/lib/personalization';
import { loadPracticeData, buildTodayPlan } from '@/lib/adaptivePlan';

export default function PracticeMode() {
  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const navigate = useNavigate();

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
          <h2 className="font-display text-xl font-semibold">Ready to start practicing?</h2>
          <p className="text-sm text-muted-foreground mt-2 max-w-sm mx-auto">
            Practice Mode helps you complete your daily practice plan one task at a time, with a built-in timer and space to reflect after each session.
          </p>
          <div className="text-left mt-5 max-w-sm mx-auto">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">To get started:</p>
            <ol className="space-y-2 text-sm text-foreground/90">
              <li className="flex gap-2"><span className="font-semibold text-primary">1.</span> Go to the <span className="font-semibold">Planner</span>.</li>
              <li className="flex gap-2"><span className="font-semibold text-primary">2.</span> Add your first piano piece and lesson notes.</li>
              <li className="flex gap-2"><span className="font-semibold text-primary">3.</span> Cadence builds your weekly practice plan automatically.</li>
              <li className="flex gap-2"><span className="font-semibold text-primary">4.</span> Return here to begin today's practice session.</li>
            </ol>
          </div>
          <button onClick={() => navigate('/planner')} className="btn-primary mt-6 w-full max-w-xs mx-auto">
            Go to Planner <ChevronLeft className="w-4 h-4 rotate-180" />
          </button>
        </div>
      </div>
    );
  }

  return (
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
  );
}

function PracticeWorkspace({ task, onBack, onChanged, navigate }) {
  const targetSeconds = (task.minutes || 10) * 60;
  const [seconds, setSeconds] = useState(targetSeconds);
  const [running, setRunning] = useState(false);
  const [showReflection, setShowReflection] = useState(false);
  const [completing, setCompleting] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    if (running) {
      timerRef.current = setInterval(() => {
        setSeconds((s) => {
          if (s <= 1) {
            clearInterval(timerRef.current);
            setRunning(false);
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

  const complete = async () => {
    setCompleting(true);
    // Persist completion so history + streaks track. If the plan item already
    // has a persisted record, mark it done; otherwise create one on the fly.
    if (task.persistedId) {
      await base44.entities.PracticeTask.update(task.persistedId, { completed: true, completed_date: new Date().toISOString() });
    } else {
      await base44.entities.PracticeTask.create({
        title: task.title,
        piece_id: task.piece_id || null,
        piece_title: task.piece_title || null,
        section_id: task.section_id || null,
        focus: task.focus || '',
        assigned_date: todayDateStr(),
        estimated_minutes: task.minutes || 10,
        priority: task.priority || 'medium',
        type: task.piece_id ? 'piece' : 'technique',
        completed: true,
        completed_date: new Date().toISOString(),
      });
    }
    if (task.section_id) {
      const sec = await base44.entities.Section.get(task.section_id).catch(() => null);
      if (sec) await base44.entities.Section.update(task.section_id, { times_practiced: (sec.times_practiced || 0) + 1 });
    }
    setCompleting(false);
    setShowReflection(true);
  };

  if (showReflection) {
    return (
      <div className="space-y-4 pt-2 animate-in">
        <ReflectionForm
          pieceTitle={task.piece_title || task.title}
          defaultMinutes={Math.max(1, Math.round((targetSeconds - seconds) / 60))}
          onSubmit={async (data) => {
            await base44.entities.Reflection.create({
              ...data,
              practice_date: todayDateStr(),
              piece_id: task.piece_id,
              piece_title: task.piece_title,
            });
            // Adapt the practiced section's priority from the reflection so the
            // adaptive planner visibly responds to the student's progress.
            if (task.section_id && data.difficulty) {
              try {
                const sec = await base44.entities.Section.get(task.section_id);
                if (sec) {
                  let priority = sec.priority || 'medium';
                  let needsMore = !!sec.needs_more_practice;
                  if (data.difficulty === 'needs_work') {
                    priority = 'high';
                    needsMore = true;
                  } else if (data.difficulty === 'comfortable') {
                    priority = priority === 'high' ? 'medium' : priority;
                    needsMore = false;
                  } else if (data.difficulty === 'easy') {
                    priority = priority === 'high' ? 'medium' : priority === 'medium' ? 'low' : priority;
                    needsMore = false;
                  }
                  await base44.entities.Section.update(task.section_id, { priority, needs_more_practice: needsMore });
                }
              } catch {}
            }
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

      {/* Timer */}
      <div className="card p-6 text-center">
        <div className="font-display text-5xl font-semibold tabular-nums">{formatDuration(seconds)}</div>
        <p className="text-xs text-muted-foreground mt-1">
          {seconds === 0 ? "Time's up — nice work!" : `of ${task.minutes} min target`}
        </p>
        <div className="flex items-center justify-center gap-3 mt-5">
          <button onClick={() => setRunning((r) => !r)} disabled={seconds === 0} className="btn-primary px-6 disabled:opacity-50">
            {running ? <><Pause className="w-4 h-4" /> Pause</> : <><Play className="w-4 h-4" /> Start</>}
          </button>
          <button onClick={() => { setSeconds(targetSeconds); setRunning(false); }} className="btn-ghost">
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
        </div>
      </div>

      {/* Teacher notes */}
      {task.focus && (
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-2">
            <StickyNote className="w-4 h-4 text-accent" />
            <h3 className="font-semibold text-sm">Focus for this session</h3>
          </div>
          <p className="text-sm text-foreground/80">{task.focus}</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => navigate('/recording')} className="card p-4 flex flex-col items-center gap-2 active:scale-95 transition">
          <Mic className="w-6 h-6 text-primary" />
          <span className="text-sm font-semibold">Record</span>
        </button>
        <button onClick={() => navigate('/progress')} className="card p-4 flex flex-col items-center gap-2 active:scale-95 transition">
          <Flag className="w-6 h-6 text-accent" />
          <span className="text-sm font-semibold">Mark difficult</span>
        </button>
      </div>

      <button onClick={complete} disabled={completing} className="btn-primary w-full py-3.5">
        <Check className="w-5 h-5" /> {completing ? 'Saving…' : 'Mark complete & reflect'}
      </button>
    </div>
  );
}