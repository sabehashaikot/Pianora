import { addDays, todayDateStr } from './practiceUtils';
import { personalizePool, adjustedSlots } from './personalization';

const DOW_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function sectionWeight(s) {
  const base = { new: 5, learning: 5, improving: 3, confident: 2, mastered: 1 }[s.status] || 3;
  return base + (s.priority === 'high' ? 1 : 0);
}
function pieceWeight(p) {
  return { performance_ready: 4, learning: 3, in_progress: 2, polished: 2 }[p.status] || 2;
}

function buildPool(pieces, sections, personalization) {
  const pool = [];
  pieces.forEach((p) => {
    const secs = sections.filter((s) => s.piece_id === p.id);
    if (secs.length === 0) {
      pool.push({
        key: p.id,
        piece_id: p.id,
        piece_title: p.title,
        section_id: null,
        title: `Run-through · ${p.title}`,
        focus: p.teacher_notes || 'Polishing & musicality — aim for one expressive full pass.',
        minutes: 10 + (p.difficulty || 2) * 3,
        weight: pieceWeight(p),
      });
    } else {
      secs.forEach((s) => {
        pool.push({
          key: s.id,
          piece_id: p.id,
          piece_title: p.title,
          section_id: s.id,
          title: s.name,
          focus: s.focus || s.teacher_notes || p.teacher_notes || `Practice ${s.name} slowly and evenly.`,
          minutes: 5 + (s.difficulty || 2) * 3,
          weight: sectionWeight(s),
        });
      });
    }
  });
  pool.sort((a, b) => b.weight - a.weight);
  return personalizePool(pool, personalization);
}

const SLOTS_BY_MINUTES = {
  '15 minutes': 1,
  '30 minutes': 2,
  '45 minutes': 3,
  '60 minutes': 4,
  '90+ minutes': 5,
};

// Returns { [isoDate]: { items: [...], isLesson: boolean } }
export function buildWeekPlan(weekStart, pieces, sections, tasks, reflections, lessonDay, practiceDays, dailyMinutes, personalization) {
  const today = todayDateStr();
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekSet = new Set(days);
  const pool = buildPool(pieces, sections, personalization);
  const practiceSet = Array.isArray(practiceDays) && practiceDays.length ? new Set(practiceDays) : null;
  const baseSlots = SLOTS_BY_MINUTES[dailyMinutes] || 3;

  // Count what's already been practiced this week per item (completed tasks + reflections)
  const practiced = {};
  for (const t of tasks) {
    const d = (t.assigned_date || '').slice(0, 10);
    if (weekSet.has(d) && t.completed) {
      const k = t.section_id || t.piece_id || t.title;
      practiced[k] = (practiced[k] || 0) + 1;
    }
  }
  for (const r of reflections) {
    const d = (r.practice_date || '').slice(0, 10);
    if (weekSet.has(d) && (r.session_minutes || 0) > 0 && r.piece_id) {
      practiced[r.piece_id] = (practiced[r.piece_id] || 0) + 1;
    }
  }

  const map = {};
  let cursor = 0;
  days.forEach((d) => {
    const [y, m, dd] = d.split('-').map(Number);
    const wdName = DOW_FULL[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()];
    const isLesson = !!(lessonDay && lessonDay === wdName);

    let ordered = [...pool];
    if (pool.length) {
      if (d < today) {
        // Past days: show the originally-intended high-priority plan (crossed off in UI).
        ordered.sort((a, b) => b.weight - a.weight);
      } else {
        // Today/future: surface least-practiced items first so the week adapts.
        ordered.sort((a, b) => (practiced[a.key] || 0) - (practiced[b.key] || 0) || b.weight - a.weight);
      }
    }
    const isPracticeDay = !practiceSet || practiceSet.has(wdName);
    const slots = adjustedSlots(baseSlots, isPracticeDay, isLesson, personalization);
    const items = [];
    for (let k = 0; k < ordered.length && items.length < slots; k++) {
      const it = ordered[(cursor + k) % ordered.length];
      if (!items.some((x) => x.key === it.key)) items.push(it);
    }
    cursor = pool.length ? (cursor + slots) % pool.length : 0;
    map[d] = { items, isLesson };
  });
  return map;
}