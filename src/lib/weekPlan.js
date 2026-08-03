import { addDays, todayDateStr } from './practiceUtils';
import { personalizePool, adjustedSlots } from './personalization';

const DOW_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function sectionWeight(s) {
  const base = { new: 5, learning: 5, improving: 3, confident: 2, mastered: 1 }[s.status] || 3;
  return base + (s.priority === 'high' ? 1 : 0) + (s.needs_more_practice ? 2 : 0);
}
function pieceWeight(p) {
  const base = { performance_ready: 4, learning: 3, in_progress: 2, polished: 2 }[p.status] || 2;
  return base + (p.priority === 'high' ? 1 : 0);
}

// --- Progress-aware weighting (recordings + reflections) --------------------

function recordingTrend(pieceId, sectionId, recordings) {
  const recs = (recordings || []).filter((r) => r.piece_id === pieceId && (!sectionId || r.section_id === sectionId));
  if (!recs.length) return null;
  return { avg: recs.reduce((s, r) => s + (r.overall_score || 0), 0) / recs.length, count: recs.length };
}

function reflectionFocus(pieceId, reflections) {
  const refs = (reflections || []).filter((r) => r.piece_id === pieceId);
  return refs[0] || null; // list is sorted -created_date → newest first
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
      f = `${f} · recordings show this needs work (${Math.round(rec.avg)}/100)`;
    } else if (rec.avg >= 82) {
      w *= 0.7;
      f = `${f} · recordings sound solid — shift toward expression`;
    }
  }
  if (ref) {
    if (ref.difficulty === 'needs_work') {
      w *= 1.3;
      f = `${f} · recent reflection: needs more work`;
    } else if (ref.difficulty === 'easy') {
      w *= 0.9;
      f = `${f} · felt easy — ready to progress`;
    } else {
      const text = `${ref.difficult_part || ''} ${ref.improved_part || ''} ${ref.focus_next || ''}`.toLowerCase();
      if (/rhythm|timing|tempo|uneven|rush/.test(text)) {
        w *= 1.15;
        f = `${f} · reflection flagged rhythm`;
      } else if (/confident|solid|easy|comfortable|master|fluent/.test(text)) {
        w *= 0.9;
      }
    }
  }
  return { w, f };
}

function makeSectionItem(p, s, rec, ref) {
  let w = sectionWeight(s);
  let f = s.focus || s.teacher_notes || p.teacher_notes || `Practice ${s.name} slowly and evenly.`;
  ({ w, f } = applyProgress(w, f, rec, ref));
  if (s.needs_more_practice) f = `${f} · flagged for extra practice`;
  return {
    key: s.id,
    piece_id: p.id,
    piece_title: p.title,
    section_id: s.id,
    title: s.name,
    focus: f,
    minutes: 5 + (s.difficulty || 2) * 3,
    weight: w,
    priority: s.priority || 'medium',
  };
}

function makeRunThrough(p, rec, ref) {
  let w = pieceWeight(p);
  let f = p.teacher_notes || 'Polishing & musicality — aim for one expressive full pass.';
  ({ w, f } = applyProgress(w, f, rec, ref));
  return {
    key: p.id,
    piece_id: p.id,
    piece_title: p.title,
    section_id: null,
    title: `Run-through · ${p.title}`,
    focus: f,
    minutes: 10 + (p.difficulty || 2) * 3,
    weight: w,
    priority: p.priority || 'medium',
  };
}

const SLOTS_BY_MINUTES = {
  '15 minutes': 1,
  '30 minutes': 2,
  '45 minutes': 3,
  '60 minutes': 4,
  '90+ minutes': 5,
};

/**
 * Builds an adaptive weekly plan that progresses naturally through each
 * piece's sections. Rather than repeating the same section every day, the
 * plan advances to the next section as completions accumulate — so Monday
 * covers "Measures 1–16" and Wednesday moves on to "Measures 17–32".
 *
 * Progression inputs:
 *  - Completion history (tasks completed for a piece → advance one step)
 *  - Reflection difficulty (needs_work → hold; easy → skip ahead)
 *  - Recording scores (low → boost; high → shift to expression)
 *  - Section "needs more practice" flag (hold + boost until cleared)
 *  - Piece priority / paused status / goal phase
 *
 * Past completed sessions are preserved; missed days roll the current
 * section forward automatically. Recordings are optional — the plan works
 * fully without them.
 */
export function buildWeekPlan(weekStart, pieces, sections, tasks, reflections, lessonDay, practiceDays, dailyMinutes, personalization, recordings) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekStartStr = days[0];
  const practiceSet = Array.isArray(practiceDays) && practiceDays.length ? new Set(practiceDays) : null;
  const baseSlots = SLOTS_BY_MINUTES[dailyMinutes] || 3;

  // Paused pieces never appear in the plan.
  const activePieces = (pieces || []).filter((p) => !p.paused);

  // Per-piece section lists, ordered in the natural sequence the user added
  // them (oldest first) so progression walks forward through the piece.
  const pieceSections = {};
  activePieces.forEach((p) => {
    pieceSections[p.id] = (sections || [])
      .filter((s) => s.piece_id === p.id)
      .sort((a, b) => (a.created_date || '').localeCompare(b.created_date || '') || (a.difficulty || 2) - (b.difficulty || 2));
  });

  // Cumulative completions per piece — drives natural section progression.
  // Pre-seed with historical completions (before this week) so a piece that's
  // already been practiced doesn't restart at section 0.
  const completions = {};
  (tasks || []).forEach((t) => {
    if (t.completed && t.piece_id && (t.assigned_date || '').slice(0, 10) < weekStartStr) {
      completions[t.piece_id] = (completions[t.piece_id] || 0) + 1;
    }
  });

  const map = {};
  days.forEach((d) => {
    const [y, m, dd] = d.split('-').map(Number);
    const wdName = DOW_FULL[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()];
    const isLesson = !!(lessonDay && lessonDay === wdName);
    const isPracticeDay = !practiceSet || practiceSet.has(wdName);
    const slots = adjustedSlots(baseSlots, isPracticeDay, isLesson, personalization);

    const candidates = [];
    activePieces.forEach((p) => {
      const secs = pieceSections[p.id] || [];
      const ref = reflectionFocus(p.id, reflections);
      const rec = recordingTrend(p.id, null, recordings);

      if (secs.length === 0) {
        candidates.push(makeRunThrough(p, rec, ref));
        return;
      }

      // A section flagged for extra practice holds progression and takes
      // priority until the user clears the flag.
      const flagged = secs.find((s) => s.needs_more_practice);
      if (flagged) {
        const sRec = recordingTrend(p.id, flagged.id, recordings) || rec;
        candidates.push(makeSectionItem(p, flagged, sRec, ref));
        return;
      }

      // Natural progression: advance through the section list as completions
      // accumulate. Reflection difficulty can hold or skip a step.
      const pieceCompl = completions[p.id] || 0;
      let idx = pieceCompl % secs.length;
      if (ref?.difficulty === 'needs_work' && idx > 0) {
        idx = idx - 1; // hold on the previous section for another pass
      } else if (ref?.difficulty === 'easy') {
        idx = (idx + 1) % secs.length; // skip ahead — ready for the next challenge
      }
      // Once every section has been practiced at least once and the latest
      // reflection isn't asking for more work, shift to polishing /
      // run-throughs instead of repeating the same completed section.
      if (pieceCompl >= secs.length && ref?.difficulty !== 'needs_work') {
        candidates.push(makeRunThrough(p, rec, ref));
        return;
      }
      const sec = secs[idx];
      const sRec = recordingTrend(p.id, sec.id, recordings) || rec;
      candidates.push(makeSectionItem(p, sec, sRec, ref));
    });

    const ordered = personalizePool([...candidates], personalization);
    ordered.sort((a, b) => b.weight - a.weight);
    const items = ordered.slice(0, slots);
    map[d] = { items, isLesson };

    // Accumulate this day's actual completions so the next day progresses.
    const dayTasks = (tasks || []).filter(
      (t) => (t.assigned_date || '').slice(0, 10) === d && t.completed && t.piece_id,
    );
    dayTasks.forEach((t) => {
      completions[t.piece_id] = (completions[t.piece_id] || 0) + 1;
    });
  });
  return map;
}