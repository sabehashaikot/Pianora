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

// --- Progress-aware weighting (recordings + reflections) --------------------

function recordingTrend(pieceId, sectionId, recordings) {
  const recs = (recordings || []).filter((r) => r.piece_id === pieceId && (!sectionId || r.section_id === sectionId));
  if (!recs.length) return null;
  const avg = recs.reduce((s, r) => s + (r.overall_score || 0), 0) / recs.length;
  return { avg, count: recs.length };
}

function reflectionFocus(pieceId, reflections) {
  const refs = (reflections || []).filter((r) => r.piece_id === pieceId);
  if (!refs.length) return null;
  return refs[0]; // list is sorted -created_date → newest first
}

// Adjusts weight + focus text based on recording scores and the latest
// self-reflection. Struggling passages get boosted; confident ones shift
// toward expression and run-throughs so the plan keeps learning from progress.
function applyProgress(weight, focus, rec, ref) {
  let w = weight;
  let f = focus;
  if (rec) {
    if (rec.avg < 60) {
      w *= 1.4;
      f = `${f} · recordings show this passage still needs work (${Math.round(rec.avg)}/100)`;
    } else if (rec.avg >= 82) {
      w *= 0.7;
      f = `${f} · recordings sound solid — shift toward expression & full run-throughs`;
    }
  }
  if (ref) {
    const text = `${ref.difficult_part || ''} ${ref.improved_part || ''} ${ref.focus_next || ''}`.toLowerCase();
    if (/rhythm|timing|tempo|uneven|rush|steady/.test(text)) {
      w *= 1.15;
      f = `${f} · recent reflection flagged rhythm — work with a metronome`;
    } else if (/confident|solid|easy|comfortable|master|fluent/.test(text)) {
      w *= 0.85;
      f = `${f} · feeling confident — move toward performance simulations`;
    }
  }
  return { w, f };
}

function buildPool(pieces, sections, personalization, recordings, reflections) {
  const pool = [];
  pieces.forEach((p) => {
    const secs = sections.filter((s) => s.piece_id === p.id);
    const rec = recordingTrend(p.id, null, recordings);
    const ref = reflectionFocus(p.id, reflections);
    if (secs.length === 0) {
      let w = pieceWeight(p);
      let f = p.teacher_notes || 'Polishing & musicality — aim for one expressive full pass.';
      ({ w, f } = applyProgress(w, f, rec, ref));
      pool.push({
        key: p.id,
        piece_id: p.id,
        piece_title: p.title,
        section_id: null,
        title: `Run-through · ${p.title}`,
        focus: f,
        minutes: 10 + (p.difficulty || 2) * 3,
        weight: w,
        priority: p.priority || 'medium',
      });
    } else {
      secs.forEach((s) => {
        let w = sectionWeight(s);
        let f = s.focus || s.teacher_notes || p.teacher_notes || `Practice ${s.name} slowly and evenly.`;
        const sRec = recordingTrend(p.id, s.id, recordings) || rec;
        ({ w, f } = applyProgress(w, f, sRec, ref));
        pool.push({
          key: s.id,
          piece_id: p.id,
          piece_title: p.title,
          section_id: s.id,
          title: s.name,
          focus: f,
          minutes: 5 + (s.difficulty || 2) * 3,
          weight: w,
          priority: s.priority || 'medium',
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
export function buildWeekPlan(weekStart, pieces, sections, tasks, reflections, lessonDay, practiceDays, dailyMinutes, personalization, recordings) {
  const today = todayDateStr();
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekSet = new Set(days);
  const pool = buildPool(pieces, sections, personalization, recordings, reflections);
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