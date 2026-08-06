import { addDays, todayDateStr } from './practiceUtils';
import { personalizePool, adjustedBudget } from './personalization';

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

// Adjusts weight, focus text, AND priority based on recording scores and the
// latest self-reflection. Struggling passages get boosted to high priority;
// confident ones shift toward expression and lower priority. This makes the
// reflection's influence immediately visible in the next session's plan.
function applyProgress(weight, focus, rec, ref) {
  let w = weight;
  let f = focus;
  let priority = null;
  if (rec) {
    if (rec.avg < 60) {
      w *= 1.4;
      f = `${f} · recordings show this needs work (${Math.round(rec.avg)}/100)`;
      priority = 'high';
    } else if (rec.avg >= 82) {
      w *= 0.7;
      f = `${f} · recordings sound solid — shift toward expression`;
    }
  }
  if (ref) {
    if (ref.difficulty === 'needs_work') {
      w *= 1.3;
      f = `${f} · ⚠ needs more work — reviewing before moving on`;
      priority = 'high';
    } else if (ref.difficulty === 'easy') {
      w *= 0.9;
      f = `${f} · felt easy — ready to progress`;
      priority = 'low';
    } else if (ref.difficulty === 'comfortable') {
      w *= 0.9;
      f = `${f} · felt comfortable — continuing to progress`;
      priority = 'medium';
    }
  }
  return { w, f, priority };
}

function makeSectionItem(p, s, rec, ref) {
  let w = sectionWeight(s);
  let f = s.focus || s.teacher_notes || p.teacher_notes || `Practice ${s.name} slowly and evenly.`;
  const prog = applyProgress(w, f, rec, ref);
  w = prog.w;
  f = prog.f;
  let priority = s.priority || 'medium';
  if (prog.priority === 'high') priority = 'high';
  else if (prog.priority === 'low') priority = 'low';
  else if (prog.priority === 'medium' && priority === 'high') priority = 'medium';
  if (s.needs_more_practice) {
    f = `${f} · flagged for extra practice`;
    priority = 'high';
  }
  return {
    key: s.id,
    piece_id: p.id,
    piece_title: p.title,
    section_id: s.id,
    title: s.name,
    focus: f,
    minutes: 5 + (s.difficulty || 2) * 3,
    weight: w,
    priority,
  };
}

function makeRunThrough(p, rec, ref) {
  let w = pieceWeight(p);
  let f = p.teacher_notes || 'Polishing & musicality — aim for one expressive full pass.';
  const prog = applyProgress(w, f, rec, ref);
  w = prog.w;
  f = prog.f;
  // Run-throughs have no section to flag, so the reflection's effect on
  // priority is applied directly here — needs_work → high, easy → lower,
  // comfortable → lower by one step.
  let priority = p.priority || 'medium';
  if (prog.priority === 'high') priority = 'high';
  else if (prog.priority === 'low') priority = 'low';
  else if (prog.priority === 'medium' && priority === 'high') priority = 'medium';
  return {
    key: p.id,
    piece_id: p.id,
    piece_title: p.title,
    section_id: null,
    title: `Run-through · ${p.title}`,
    focus: f,
    minutes: 10 + (p.difficulty || 2) * 3,
    weight: w,
    priority,
  };
}

const MINUTES_MAP = {
  '15 minutes': 15,
  '30 minutes': 30,
  '45 minutes': 45,
  '60 minutes': 60,
  '90+ minutes': 90,
};

/**
 * Builds an adaptive weekly plan that progresses naturally through each
 * piece's sections and carries over incomplete tasks from previous days.
 *
 * Adaptation inputs:
 *  - Completion history (tasks completed for a piece → advance one step)
 *  - Reflection difficulty (needs_work → hold + boost to high; easy → skip ahead)
 *  - Recording scores (low → boost; high → shift to expression)
 *  - Section "needs more practice" flag (hold + boost until cleared)
 *  - Piece priority / paused status / goal phase
 *  - Incomplete tasks from prior days (carried forward as high-priority items)
 *
 * Past completed sessions are preserved; missed days roll the current
 * section forward automatically. Recordings are optional — the plan works
 * fully without them. The plan is recomputed on every page load so any
 * change (new piece, new reflection, edited schedule) reshapes it instantly.
 */
export function buildWeekPlan(weekStart, pieces, sections, tasks, reflections, lessonDay, practiceDays, dailyMinutes, personalization, recordings) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekStartStr = days[0];
  const practiceSet = Array.isArray(practiceDays) && practiceDays.length ? new Set(practiceDays) : null;
  const baseBudget = MINUTES_MAP[dailyMinutes] || 30;
  const todayStr = todayDateStr();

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
    const budget = adjustedBudget(baseBudget, isPracticeDay, isLesson, personalization);

    // --- Carry-over: incomplete tasks from previous days this week ---------
    // These are injected as high-priority items so the student finishes them
    // before new material. We deduplicate by piece+section so a piece with
    // multiple incomplete tasks only carries forward the most recent one.
    // Only show carry-over for today and future days — past days are
    // historical and showing a warning there doesn't help the student.
    const isPastDay = d < todayStr;
    const carryOverTasks = isPastDay ? [] : (tasks || []).filter((t) => {
      const ad = (t.assigned_date || '').slice(0, 10);
      return ad < d && !t.completed && t.piece_id;
    });
    const carrySeen = new Set();
    const carryOverItems = [];
    carryOverTasks.forEach((t) => {
      const dedupKey = t.section_id || t.piece_id || t.title;
      if (carrySeen.has(dedupKey)) return;
      carrySeen.add(dedupKey);
      carryOverItems.push({
        key: 'carry:' + t.id,
        carryOverTaskId: t.id,
        piece_id: t.piece_id || null,
        piece_title: t.piece_title || null,
        section_id: t.section_id || null,
        title: t.title,
        focus: (t.focus ? t.focus + ' · ' : '') + 'carried over — finish this first',
        minutes: t.estimated_minutes || 10,
        weight: 100,
        priority: 'high',
        carryOver: true,
      });
    });

    // --- Regular candidates (skip pieces/sections already carried over) ----
    const candidates = [];
    activePieces.forEach((p) => {
      const secs = pieceSections[p.id] || [];
      const ref = reflectionFocus(p.id, reflections);
      const rec = recordingTrend(p.id, null, recordings);

      if (secs.length === 0) {
        // No sections yet — suggest learning the piece, not a run-through.
        if (carrySeen.has(p.id)) return;
        candidates.push({
          key: p.id,
          piece_id: p.id,
          piece_title: p.title,
          section_id: null,
          title: `Learn · ${p.title}`,
          focus: p.teacher_notes || 'Break this piece into sections and practice each one slowly.',
          minutes: 10 + (p.difficulty || 2) * 3,
          weight: pieceWeight(p),
          priority: p.priority || 'medium',
        });
        return;
      }

      // A section flagged for extra practice holds progression and takes
      // priority until the user clears the flag.
      const flagged = secs.find((s) => s.needs_more_practice);
      if (flagged) {
        if (carrySeen.has(flagged.id)) return; // already carried over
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
      // Once every section has been practiced multiple times and the latest
      // reflection isn't asking for more work, shift to polishing /
      // run-throughs instead of repeating the same completed section.
      const runThroughThreshold = Math.max(secs.length * 3, 3);
      if (pieceCompl >= runThroughThreshold && ref?.difficulty !== 'needs_work') {
        if (!carrySeen.has(p.id)) candidates.push(makeRunThrough(p, rec, ref));
        return;
      }
      const sec = secs[idx];
      if (carrySeen.has(sec.id)) return; // skip if already carried over
      const sRec = recordingTrend(p.id, sec.id, recordings) || rec;
      candidates.push(makeSectionItem(p, sec, sRec, ref));
    });

    // --- Merge: fill within the daily minutes budget -----------------------
    // Carry-over items (unfinished from previous days) go first — they're
    // the highest priority. Regular candidates follow, sorted by weight.
    // Items that don't fit within the budget are skipped and naturally roll
    // forward: carry-over items reappear on the next day (still incomplete),
    // and regular items appear because the completion counter hasn't advanced.
    // This keeps the daily total ≈ the user's selected practice duration.
    const ordered = personalizePool([...candidates], personalization);
    ordered.sort((a, b) => b.weight - a.weight);

    let budgetUsed = 0;
    const carryItems = [];
    for (const item of carryOverItems) {
      if (carryItems.length > 0 && budgetUsed + item.minutes > budget) continue;
      carryItems.push(item);
      budgetUsed += item.minutes;
    }
    const regularItems = [];
    for (const item of ordered) {
      const totalScheduled = carryItems.length + regularItems.length;
      if (totalScheduled === 0 && budget > 0) {
        regularItems.push(item);
        budgetUsed += item.minutes;
      } else if (budgetUsed + item.minutes <= budget) {
        regularItems.push(item);
        budgetUsed += item.minutes;
      }
    }
    const items = [...carryItems, ...regularItems];

    // Warning: only for today, based on what happened on the most recent
    // day that has incomplete carry-over tasks. If the user practiced that
    // day (reflection with session_minutes > 0) but didn't finish →
    // "incomplete". If they didn't practice at all → "skipped". Future
    // and past days get no warning.
    let warning = null;
    if (d === todayStr && carryOverTasks.length > 0) {
      const dates = carryOverTasks.map((t) => (t.assigned_date || '').slice(0, 10)).filter(Boolean);
      const mostRecent = dates.length ? dates.sort().reverse()[0] : null;
      if (mostRecent) {
        // A lesson day counts as a completed practice session — the lesson
        // itself is practice, so never show a "skipped" warning for it.
        const [ly, lm, ldd] = mostRecent.split('-').map(Number);
        const mostRecentDow = DOW_FULL[new Date(Date.UTC(ly, lm - 1, ldd)).getUTCDay()];
        const wasLessonDay = lessonDay === mostRecentDow;
        if (wasLessonDay) {
          warning = null;
        } else {
          const practiced = (reflections || []).some(
            (r) => (r.practice_date || '').slice(0, 10) === mostRecent && (r.session_minutes || 0) > 0,
          );
          warning = practiced ? 'incomplete' : 'skipped';
        }
      }
    }

    map[d] = { items, isLesson, carryOverCount: carryOverItems.length, warning };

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