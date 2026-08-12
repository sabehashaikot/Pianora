import { addDays, todayDateStr, formatDate } from '@/lib/practiceUtils';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DOW_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// dayInfo: { [isoDate]: { total, completed, practiced } }
export default function WeekCalendar({ weekStart, selected, onSelect, dayInfo = {}, lessonDay, eventDays = {}, onPrev, onNext }) {
  const today = todayDateStr();
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekEnd = addDays(weekStart, 6);
  const isCurrentWeek = weekStart <= today && today <= weekEnd;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <button
          onClick={onPrev}
          className="p-1.5 rounded-full hover:bg-secondary active:scale-95 transition"
          aria-label="Previous week"
        >
          <ChevronLeft className="w-4 h-4 text-muted-foreground" />
        </button>
        <span className="text-xs font-semibold text-muted-foreground">
          {isCurrentWeek
            ? 'This Week'
            : `${formatDate(weekStart, { month: 'short', day: 'numeric' })} – ${formatDate(weekEnd, { month: 'short', day: 'numeric' })}`}
        </span>
        <button
          onClick={onNext}
          className="p-1.5 rounded-full hover:bg-secondary active:scale-95 transition"
          aria-label="Next week"
        >
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>
      <div className="flex gap-1.5">
        {days.map((iso) => {
          const [y, m, dd] = iso.split('-').map(Number);
          const date = new Date(Date.UTC(y, m - 1, dd));
          const dow = DOW[date.getUTCDay()];
          const fullDow = DOW_FULL[date.getUTCDay()];
          const num = dd;
          const isSel = iso === selected;
          const isToday = iso === today;
          const isLesson = !!(lessonDay && lessonDay === fullDow);
          const ev = eventDays[iso];
          const isEventDay = !!ev;
          const info = dayInfo[iso] || {};
          const practiced = info.practiced;
          const hasTasks = info.total > 0;
          const allDone = hasTasks && info.completed === info.total;

          const dotColor = isLesson
            ? 'bg-primary'
            : practiced || allDone
              ? 'bg-emerald-400'
              : hasTasks
                ? 'bg-accent'
                : 'bg-transparent';

          return (
            <button
              key={iso}
              onClick={() => onSelect(iso)}
              className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-2xl border transition active:scale-95 ${
                isSel
                  ? 'bg-primary text-white border-primary shadow-md shadow-primary/25'
                  : isLesson
                    ? 'bg-primary/10 text-primary border-primary/30'
                    : isEventDay
                      ? 'bg-accent/10 text-accent-foreground border-accent/40'
                      : 'bg-card text-foreground border-border/70'
              }`}
            >
              <span className={`text-[10px] font-semibold uppercase tracking-wide ${isSel ? 'text-white/80' : 'text-muted-foreground'}`}>
                {isLesson && !isSel ? 'Lesson' : dow}
              </span>
              <span className="text-lg font-display font-semibold leading-none">{num}</span>
              {isEventDay ? (
                <span className="text-[11px] leading-none">{ev.emoji}</span>
              ) : (
                <span className={`w-1.5 h-1.5 rounded-full ${dotColor} ${isToday && !isSel && !isLesson ? 'ring-2 ring-accent/40' : ''}`} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}