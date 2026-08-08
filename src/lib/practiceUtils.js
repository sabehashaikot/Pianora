export function dateStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayDateStr() {
  return dateStr(new Date());
}

// Converts an ISO datetime string (stored in UTC by the backend, e.g.
// "2026-08-08T05:16:00.000Z") to the user's LOCAL calendar date string
// ("2026-08-07" for a Pacific-time user). Date-only strings (already a
// local date) pass through unchanged. Without this, a user who creates
// their account late in the day in a west-of-UTC timezone would see their
// own creation day skipped because the UTC date is the next day.
export function localDateFromISO(iso) {
  if (!iso) return null;
  const str = String(iso);
  if (str.length === 10) return str;
  const d = new Date(str);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return dateStr(d);
}

export function formatMinutes(min) {
  if (!min) return '0m';
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function calculateStreak(dates) {
  if (!dates || !dates.length) return 0;
  const set = new Set(dates.map((d) => (d || '').split('T')[0]));
  let streak = 0;
  let cursor = new Date();
  if (!set.has(dateStr(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!set.has(dateStr(cursor))) return 0;
  }
  while (set.has(dateStr(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function formatDate(iso, opts) {
  if (!iso) return '';
  // Date-only strings ("2026-07-31") parse as UTC midnight, which shifts back
  // a day in west-of-UTC timezones. Append local midnight so the displayed
  // date matches the calendar date the string represents.
  const d = iso.length === 10 ? new Date(iso + 'T00:00:00') : new Date(iso);
  return d.toLocaleDateString('en-US', opts || { month: 'short', day: 'numeric' });
}

export function relativeDay(iso) {
  if (!iso) return '';
  const today = todayDateStr();
  if (iso === today) return 'Today';
  if (iso === addDays(today, -1)) return 'Yesterday';
  return formatDate(iso);
}

export const priorityStyle = {
  high: 'text-rose-600 bg-rose-50 border-rose-100',
  medium: 'text-amber-600 bg-amber-50 border-amber-100',
  low: 'text-emerald-600 bg-emerald-50 border-emerald-100',
};

export const statusStyle = {
  learning: 'bg-violet-100 text-violet-700',
  in_progress: 'bg-amber-100 text-amber-700',
  polished: 'bg-emerald-100 text-emerald-700',
  performance_ready: 'bg-rose-100 text-rose-700',
  new: 'bg-slate-100 text-slate-600',
  improving: 'bg-sky-100 text-sky-700',
  confident: 'bg-emerald-100 text-emerald-700',
  mastered: 'bg-violet-100 text-violet-700',
};

export const statusLabels = {
  learning: 'Learning',
  in_progress: 'In Progress',
  polished: 'Polished',
  performance_ready: 'Recital Ready',
  new: 'New',
  improving: 'Improving',
  confident: 'Confident',
  mastered: 'Mastered',
};

export function scoreColor(score) {
  if (score >= 85) return 'text-emerald-600';
  if (score >= 70) return 'text-amber-600';
  return 'text-rose-500';
}