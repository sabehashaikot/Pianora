import { useNavigate } from 'react-router-dom';
import { Check, Clock, Music2, GraduationCap, Sparkles, Pencil, Trash2, Mic } from 'lucide-react';
import { relativeDay, formatMinutes, priorityStyle } from '@/lib/practiceUtils';

export default function DayPlan({ date, items = [], onToggle, onAdd, onEdit, onDelete }) {
  const total = items.length;
  const done = items.filter((i) => i.completed).length;
  const minutes = items.reduce((s, i) => s + (i.minutes || 0), 0);
  const isEventDay = items.some((i) => i.type === 'event');

  return (
    <section className="card p-4 space-y-3 animate-in">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg font-semibold">{relativeDay(date)}</h3>
          <p className="text-xs text-muted-foreground">
            {isEventDay ? 'Performance day' : total ? `${total} planned · ${formatMinutes(minutes)} · ${done} done` : 'No practice planned yet'}
          </p>
        </div>
        {!isEventDay && <button onClick={onAdd} className="btn-ghost px-3 py-2 text-xs">+ Task</button>}
      </div>

      {total === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/70 py-6 text-center">
          <Music2 className="w-6 h-6 mx-auto text-muted-foreground/40" />
          <p className="text-xs text-muted-foreground mt-2">Add pieces with lesson notes to build your week.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            item.type === 'event' ? <EventRow key={item.key} item={item} /> : <ItemRow key={item.key} item={item} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </div>
      )}
    </section>
  );
}

function EventRow({ item }) {
  return (
    <div className="rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/8 to-transparent p-5 text-center">
      <div className="text-4xl mb-2">{item.emoji}</div>
      <p className="font-display text-lg font-semibold text-primary">{item.title}</p>
      <p className="text-sm text-foreground/80 mt-2 leading-relaxed">{item.message}</p>
    </div>
  );
}

function ItemRow({ item, onToggle, onEdit, onDelete }) {
  const navigate = useNavigate();
  const isLesson = item.type === 'lesson';
  const isSugg = item.type === 'suggested';
  const canManage = !!item.persistedId && !isLesson;

  return (
    <div className={`rounded-2xl border p-3 transition ${
      item.completed ? 'border-primary/30 bg-primary/5' : 'border-border/60'
    }`}>
      <div className="flex items-start gap-3">
      <button
        disabled={!item.toggleable}
        onClick={() => onToggle?.(item)}
        className={`flex items-start gap-3 flex-1 min-w-0 text-left ${item.toggleable ? 'active:scale-[0.98]' : 'cursor-default'}`}
      >
        {isLesson ? (
          <span className="grid place-items-center w-6 h-6 rounded-full bg-primary/15 text-primary flex-shrink-0 mt-0.5">
            <GraduationCap className="w-3.5 h-3.5" />
          </span>
        ) : (
          <span className={`grid place-items-center w-6 h-6 rounded-full border-2 flex-shrink-0 mt-0.5 transition ${item.completed ? 'bg-primary border-primary text-white' : 'border-border'}`}>
            {item.completed && <Check className="w-3.5 h-3.5" />}
          </span>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className={`text-sm font-semibold truncate ${item.completed ? 'line-through text-muted-foreground' : ''}`}>{item.title}</p>
            {isLesson && <span className="pill bg-primary/15 text-primary">Lesson</span>}
            {isSugg && !item.completed && (
              <span className="pill bg-accent/15 text-accent inline-flex items-center gap-0.5"><Sparkles className="w-2.5 h-2.5" /> Suggested</span>
            )}
          </div>
          {item.piece_title && <p className="text-xs text-muted-foreground truncate">{item.piece_title}</p>}
          {item.focus && <p className="text-xs text-muted-foreground/80 mt-0.5 leading-snug">{item.focus}</p>}
        </div>
      </button>
      <div className="flex flex-col items-end gap-1 flex-shrink-0">
        {item.priority && priorityStyle[item.priority] && !isLesson && (
          <span className={`pill border ${priorityStyle[item.priority]}`}>{item.priority}</span>
        )}
        <div className="flex items-center gap-1">
          <span className="flex items-center gap-0.5 text-[11px] text-muted-foreground">
            <Clock className="w-3 h-3" /> {item.minutes || 0}m
          </span>
          {canManage && (
            <>
              <button onClick={() => onEdit?.(item)} className="p-1 text-muted-foreground hover:text-primary" aria-label="Edit task">
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => onDelete?.(item)} className="p-1 text-muted-foreground hover:text-destructive" aria-label="Delete task">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
      </div>
      {!isLesson && (
        <button
          onClick={() => navigate(`/recording?task=${item.persistedId || item.key}`)}
          className="mt-2.5 w-full flex items-center justify-center gap-1.5 rounded-xl bg-primary/8 text-primary text-xs font-semibold py-2 active:scale-[0.98] transition"
        >
          <Mic className="w-3.5 h-3.5" /> Record & Feedback
        </button>
      )}
    </div>
  );
}