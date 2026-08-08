import { Calendar } from 'lucide-react';
import { relativeDay } from '@/lib/practiceUtils';

const DIFFICULTY_LABELS = {
  easy: 'Easy',
  comfortable: 'Comfortable',
  needs_work: 'Needs Work',
};

const DIFFICULTY_STYLES = {
  easy: 'text-emerald-600',
  comfortable: 'text-primary',
  needs_work: 'text-rose-500',
};

export default function ReflectionGroup({ date, reflections }) {
  const totalMinutes = reflections.reduce((s, r) => s + (r.session_minutes || 0), 0);

  return (
    <div className="card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-xs font-semibold text-muted-foreground">{relativeDay(date)}</span>
        </div>
        <span className="text-[11px] text-muted-foreground">{totalMinutes}m total</span>
      </div>
      <div className="space-y-2">
        {reflections.map((r) => {
          const title = r.piece_title || 'General Practice';
          return (
            <div key={r.id} className="rounded-2xl border border-border/60 p-3">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-semibold truncate">{title}</p>
                {r.difficulty && (
                  <span className={`text-xs font-semibold ${DIFFICULTY_STYLES[r.difficulty] || ''}`}>
                    {DIFFICULTY_LABELS[r.difficulty] || r.difficulty}
                  </span>
                )}
              </div>
              {r.session_minutes > 0 && (
                <p className="text-xs text-muted-foreground mb-1.5">Practice time: {r.session_minutes} min</p>
              )}
              <div className="space-y-1 text-xs">
                {r.improved_part && <p><span className="text-emerald-600 font-semibold">↑</span> <span className="text-foreground/80">{r.improved_part}</span></p>}
                {r.difficult_part && <p><span className="text-rose-500 font-semibold">↓</span> <span className="text-foreground/80">{r.difficult_part}</span></p>}
                {r.focus_next && <p><span className="text-primary font-semibold">→</span> <span className="text-foreground/80">{r.focus_next}</span></p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}