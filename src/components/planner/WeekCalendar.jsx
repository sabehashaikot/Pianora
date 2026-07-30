import { addDays, todayDateStr } from '@/lib/practiceUtils';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// dayInfo: { [isoDate]: { total, completed, practiced } }
export default function WeekCalendar({ weekStart, selected, onSelect, dayInfo = {}, lessonDay }) {
  const today = todayDateStr();
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return (
    <div className="flex gap-1.5">
      {days.map((iso) => {
        const [y, m, dd] = iso.split('-').map(Number);
        const dow = DOW[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()];
        const num = dd;
        const isSel = iso === selected;
        const isToday = iso === today;
        const isLesson = !!(lessonDay && lessonDay === dow);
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
                  : 'bg-card text-foreground border-border/70'
            }`}
          >
            <span className={`text-[10px] font-semibold uppercase tracking-wide ${isSel ? 'text-white/80' : 'text-muted-foreground'}`}>
              {isLesson && !isSel ? 'Lesson' : dow}
            </span>
            <span className="text-lg font-display font-semibold leading-none">{num}</span>
            <span className={`w-1.5 h-1.5 rounded-full ${dotColor} ${isToday && !isSel && !isLesson ? 'ring-2 ring-accent/40' : ''}`} />
          </button>
        );
      })}
    </div>
  );
}