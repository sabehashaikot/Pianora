import { Check, Clock, Music2 } from 'lucide-react';
import { relativeDay, formatMinutes, priorityStyle } from '@/lib/practiceUtils';

export default function DayPlan({ date, tasks, onToggle, onAdd }) {
  const dayTasks = tasks.filter((t) => (t.assigned_date || '').slice(0, 10) === date);
  const completed = dayTasks.filter((t) => t.completed).length;
  const totalMin = dayTasks.reduce((s, t) => s + (t.estimated_minutes || 0), 0);

  return (
    <section className="card p-4 space-y-3 animate-in">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg font-semibold">{relativeDay(date)}</h3>
          <p className="text-xs text-muted-foreground">
            {dayTasks.length
              ? `${dayTasks.length} task${dayTasks.length !== 1 ? 's' : ''} · ${formatMinutes(totalMin)} planned · ${completed} done`
              : 'No practice planned yet'}
          </p>
        </div>
        <button onClick={onAdd} className="btn-ghost px-3 py-2 text-xs">
          + Task
        </button>
      </div>

      {dayTasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/70 py-6 text-center">
          <Music2 className="w-6 h-6 mx-auto text-muted-foreground/40" />
          <p className="text-xs text-muted-foreground mt-2">A rest day — or add a task to start planning.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {dayTasks.map((t) => (
            <button
              key={t.id}
              onClick={() => onToggle(t)}
              className="w-full flex items-center gap-3 rounded-2xl border border-border/60 p-3 text-left active:scale-[0.98] transition"
            >
              <span
                className={`grid place-items-center w-6 h-6 rounded-full border-2 flex-shrink-0 transition ${
                  t.completed ? 'bg-primary border-primary text-white' : 'border-border'
                }`}
              >
                {t.completed && <Check className="w-3.5 h-3.5" />}
              </span>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-semibold truncate ${t.completed ? 'line-through text-muted-foreground' : ''}`}>
                  {t.title}
                </p>
                {t.piece_title && (
                  <p className="text-xs text-muted-foreground truncate">{t.piece_title}</p>
                )}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {t.priority && priorityStyle[t.priority] && (
                  <span className={`pill border ${priorityStyle[t.priority]}`}>{t.priority}</span>
                )}
                <span className="flex items-center gap-0.5 text-[11px] text-muted-foreground">
                  <Clock className="w-3 h-3" /> {t.estimated_minutes || 0}m
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}