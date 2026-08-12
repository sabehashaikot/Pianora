import { addDays, todayDateStr, localDateFromISO } from './practiceUtils';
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

// Priority ranking used to pick which unpracticed section to introduce next
// (higher = needs attention sooner), and as a tiebreaker among due sections.
function priorityRank(priority) {
  if (priority === 'high') return 3;
  if (priority === 'low') return 1;
  return 2;
}

// Target days between practices for an active (non-graduated) section, based
// on its reflection-driven priority. High = frequent attention, Medium =
// regular but spaced, Low = maintenance-level frequency. Graduated sections
// leave this schedule entirely and move to spaced review (next_review_date).
function sectionIntervalDays(priority) {
  if (priority === 'high') return 1;
  if (priority === 'low') return 3;
  return 2;
}

// Event-aware section review interval. For pieces linked to an upcoming
// performance, the interval compresses as the event approaches so every section
// gets reviewed enough times before the deadline:
//   - performance_ready (≤3 days): every practice day for all priorities
//   - polishing (≤14 days): every day for high/medium, every 2 days for low
//   - learning (>14 days) or no event: normal priority-based spacing
// This makes the planner work backward from the event date — distributing
// reviews across the available practice days instead of using fixed spacing that
// might leave sections under-reviewed before a performance.
function effectiveInterval(priority, evPhase) {
  const base = sectionIntervalDays(priority);
  if (!evPhase || evPhase === 'learning') return base;
  if (evPhase === 'performance_ready') return 1;
  if (priority === 'high') return 1;
  if (priority === 'medium') return 1;
  return 2;
}

// A section "graduates" to spaced review once it's been reflected down to Low
// priority and practiced at least twice — i.e. the student is comfortable.
function isGraduated(s, timesPracticed) {
  return s.priority === 'low' && (timesPracticed || 0) >= 2;
}

// Calendar days between two 'YYYY-MM-DD' strings (b - a).
function daysBetween(a, b) {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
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

// Adjusts weight and focus text based on recording scores. The reflection's
// effect on priority is stored directly on the Section entity (updated in
// PracticeMode after each reflection), so it's read from s.priority in
// makeSectionItem — no need to re-derive it here.
function applyProgress(weight, focus, rec) {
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
  return { w, f };
}

function makeSectionItem(p, s, rec) {
  let w = sectionWeight(s);
  let f = s.focus || s.teacher_notes || p.teacher_notes || `Practice ${s.name} slowly and evenly.`;
  const prog = applyProgress(w, f, rec);
  w = prog.w;
  f = prog.f;
  let priority = s.priority || 'medium';
  if (s.needs_more_practice) {
    f = `${f} · flagged for extra practice`;
    priority = 'high';
  }
  // Time allocated by priority: High gets more, Low gets less, so the
  // daily budget naturally shifts toward sections that need the most work.
  const baseMinutes = 5 + (s.difficulty || 2) * 3;
  const minutes = priority === 'high' ? baseMinutes + 5 : priority === 'low' ? Math.max(5, baseMinutes - 5) : baseMinutes;
  return {
    key: s.id,
    piece_id: p.id,
    piece_title: p.title,
    section_id: s.id,
    title: s.name,
    focus: f,
    minutes,
    weight: w,
    priority,
  };
}

// The "next" section — introduced as Low priority the day after the focus
// section is first practiced. Time and priority adapt to the focus section's
// reflection-adjusted priority: if the focus section needs work (High), the
// intro gets less time and stays Low; if the focus section was Easy (Low),
// the intro bumps to Medium to use the freed-up practice time.
function makeIntroItem(p, s, focusPriority) {
  const easyFocus = focusPriority === 'low';
  return {
    key: s.id,
    piece_id: p.id,
    piece_title: p.title,
    section_id: s.id,
    title: s.name,
    focus: s.focus || `Begin exploring ${s.name} — get familiar with the notes and rhythm.`,
    minutes: easyFocus ? 5 + (s.difficulty || 2) * 3 : 5 + (s.difficulty || 2) * 2,
    weight: sectionWeight(s) * (easyFocus ? 0.6 : 0.4),
    priority: easyFocus ? 'medium' : 'low',
  };
}

function makeReviewItem(p, s) {
  const priority = s.needs_more_practice ? 'high' : (s.priority || 'low');
  const baseMinutes = 4 + (s.difficulty || 2) * 2;
  const minutes = priority === 'high' ? baseMinutes + 3 : priority === 'low' ? Math.max(4, baseMinutes - 2) : baseMinutes;
  const focus = s.needs_more_practice
    ? `${s.focus || s.name} — still needs work, review carefully.`
    : `${s.focus || `Review ${s.name}`} — keep it fresh.`;
  return {
    key: 'review:' + s.id,
    piece_id: p.id,
    piece_title: p.title,
    section_id: s.id,
    title: `Review · ${s.name}`,
    focus,
    minutes,
    weight: priority === 'high' ? 6 : priority === 'medium' ? 3 : 1.5,
    priority,
    isReview: true,
  };
}

function makeRunThrough(p, rec, ref) {
  let w = pieceWeight(p);
  let f = p.teacher_notes || 'Polishing & musicality — aim for one expressive full pass.';
  const prog = applyProgress(w, f, rec);
  w = prog.w;
  f = prog.f;
  // Run-throughs have no section to read priority from, so the latest
  // piece-level reflection still informs the run-through's priority.
  let priority = p.priority || 'medium';
  if (ref?.difficulty === 'needs_work') priority = 'high';
  else if (ref?.difficulty === 'easy') priority = 'low';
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
 * Builds an adaptive weekly plan using a focus + introduce-next model:
 *
 * Each day, a piece contributes its "focus" section (the first section that
 * hasn't graduated) plus the next section introduced as Low priority — but
 * only after the focus section has been practiced at least once, so the very
 * first session contains only the focus section.
 *
 * Progression: a section graduates when its priority is Low AND it's been
 * practiced at least 2 times. The reflection after each practice session
 * steps the section's priority up (Needs Work) or down (Easy) by one level,
 * stored on the Section entity. This makes the reflection directly control
 * the next session's schedule: Needs Work → more time at High; Easy → less
 * time at Low, eventually graduating and shifting focus to the next section.
 *
 * Adaptation inputs:
 *  - Section priority (set by reflections: Needs Work steps up, Easy steps down)
 *  - Section times_practiced (drives graduation + next-section introduction)
 *  - Recording scores (low → boost weight; high → shift to expression)
 *  - Section "needs more practice" flag (forces High priority)
 *  - Piece priority / paused status / goal phase
 *  - Incomplete tasks from prior days (carried forward as high-priority items)
 *
 * Manual tasks (scales, arpeggios, etc.) count toward the daily minutes
 * budget but don't change a repertoire section's priority unless that
 * section is actually practiced. The plan is recomputed on every page load
 * so any change reshapes it instantly.
 */
export function buildWeekPlan(weekStart, pieces, sections, tasks, reflections, lessonDay, practiceDays, dailyMinutes, personalization, recordings, accountCreatedDate) {
  // Cover 14 days (current + next week) so the next practice day is always
  // in the plan, even when it falls in the following week (e.g., student
  // practices Mon/Wed/Fri and today is Friday — next practice is next Monday).
  const days = Array.from({ length: 14 }, (_, i) => addDays(weekStart, i));
  const practiceSet = Array.isArray(practiceDays) && practiceDays.length ? new Set(practiceDays) : null;
  const baseBudget = MINUTES_MAP[dailyMinutes] || 30;
  const todayStr = todayDateStr();

  // Upcoming events (recitals, competitions, exams, performances) and the
  // per-piece event phase map, used to detect event days and prioritize
  // pieces toward readiness as their event approaches. Sourced from the
  // personalization object so the whole app stays in sync.
  const events = personalization?.events || [];
  const pieceEventPhases = personalization?.pieceEventPhases || {};

  // The account creation date — the user didn't have a Cadence account or
  // assigned practice plan before this. Any day in the current week that
  // falls before it stays completely empty (no items, no lesson, no warning),
  // regardless of what day the account was created on. The backend stores
  // created_date in UTC, so we convert it to the user's local calendar date
  // to avoid skipping the creation day itself in west-of-UTC timezones.
  const accountStart = accountCreatedDate ? localDateFromISO(accountCreatedDate) : null;

  // Paused pieces never appear in the plan.
  const activePieces = (pieces || []).filter((p) => !p.paused);

  // The day each piece was added — a piece is only scheduled from its start
  // day forward, so we never retroactively generate tasks for days before it
  // was added. A piece added today is eligible for today's schedule right away.
  const pieceStartDate = {};
  activePieces.forEach((p) => {
    pieceStartDate[p.id] = p.started_date || localDateFromISO(p.created_date);
  });

  // Per-piece section lists, ordered in the natural sequence the user added
  // them (oldest first) so progression walks forward through the piece.
  const pieceSections = {};
  activePieces.forEach((p) => {
    pieceSections[p.id] = (sections || [])
      .filter((s) => s.piece_id === p.id)
      .sort((a, b) => (a.created_date || '').localeCompare(b.created_date || '') || (a.difficulty || 2) - (b.difficulty || 2));
  });

  // Simulated times_practiced — starts from DB values and increments as we
  // walk forward through the week, so future days show the planned
  // progression (e.g., Section B appears the day after Section A is first
  // practiced). Past days are historical (DB is already accurate); today only
  // increments if the student hasn't actually practiced yet.
  const simTimesPracticed = {};
  const simNextReview = {};
  const simReviewInterval = {};
  (sections || []).forEach((s) => {
    simTimesPracticed[s.id] = s.times_practiced || 0;
    simNextReview[s.id] = s.next_review_date || null;
    simReviewInterval[s.id] = s.review_interval || 0;
  });

  // Last day each section was practiced — initialized from completed tasks so
  // the priority-frequency scheduling knows when a section was last touched.
  // simLastIntroducedSection/Date pace the introduction of new sections so we
  // don't introduce one every single day.
  const simLastPracticed = {};
  const simLastIntroducedSection = {};
  const simLastIntroducedDate = {};
  (sections || []).forEach((s) => { simLastPracticed[s.id] = null; });
  (tasks || []).forEach((t) => {
    if (t.section_id && t.completed && t.completed_date) {
      // completed_date is a UTC timestamp — convert to the user's local calendar
      // date so the "days since last practiced" math stays correct west of UTC.
      const dt = localDateFromISO(t.completed_date);
      if (dt && (!simLastPracticed[t.section_id] || dt > simLastPracticed[t.section_id])) {
        simLastPracticed[t.section_id] = dt;
      }
    }
  });

  // Pieces the student has already worked on today (completed today's
  // assigned task or submitted a reflection). Once a piece is worked today,
  // no new section is added to today's schedule — the next section lands on
  // the next practice day instead, regardless of how the student performed.
  const pieceWorkedToday = new Set();
  (tasks || []).forEach((t) => {
    if (t.completed && t.piece_id && (t.assigned_date || '').slice(0, 10) === todayStr) {
      pieceWorkedToday.add(t.piece_id);
    }
  });
  (reflections || []).forEach((r) => {
    if ((r.practice_date || '').slice(0, 10) === todayStr && (r.session_minutes || 0) > 0 && r.piece_id) {
      pieceWorkedToday.add(r.piece_id);
    }
  });

  // Sections the student already completed today (their DB times_practiced
  // already counts today's session). Used to keep the forward simulation from
  // double-counting a section that was practiced but not yet reflected on.
  const sectionsCompletedToday = new Set();
  (tasks || []).forEach((t) => {
    if (t.completed && t.section_id && (t.assigned_date || '').slice(0, 10) === todayStr) {
      sectionsCompletedToday.add(t.section_id);
    }
  });

  // Manual tasks (scales, arpeggios, warm-ups, etc.) — recurring custom
  // tasks that exist outside the repertoire. Each tracks its own priority
  // that adapts based on reflections, independent of sections. We find the
  // latest PracticeTask for each title (tasks are sorted -assigned_date) to
  // determine its current priority for future-day suggestions.
  const manualTaskLatest = {};
  (tasks || []).forEach((t) => {
    if (!t.piece_id && !t.section_id && t.title && !manualTaskLatest[t.title]) {
      manualTaskLatest[t.title] = t;
    }
  });

  const map = {};
  days.forEach((d) => {
    // Skip days before the account existed — no generated plan, no lesson,
    // no carry-over, no warning. The planner only starts tracking from the
    // account creation date forward.
    if (accountStart && d < accountStart) {
      map[d] = { items: [], isLesson: false, carryOverCount: 0, warning: null };
      return;
    }

    const [y, m, dd] = d.split('-').map(Number);
    const wdName = DOW_FULL[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()];
    const isLesson = !!(lessonDay && lessonDay === wdName);
    const isPracticeDay = !practiceSet || practiceSet.has(wdName);
    const budget = adjustedBudget(baseBudget, isPracticeDay, isLesson, personalization);

    // Event day: a recital, competition, exam, or performance. No practice
    // tasks are generated — the student performs. The day stays visible on the
    // calendar with an event marker, and the adaptive scheduler skips it so
    // tasks distribute across the remaining practice days instead.
    const dayEvent = events.find((ev) => ev.date === d);
    if (dayEvent) {
      map[d] = { items: [], isLesson: false, isEvent: true, event: dayEvent, carryOverCount: 0, warning: null };
      return;
    }

    // A lesson day is a non-practice day: no repertoire, carry-over, or
    // manual practice tasks are generated for it. The day stays visible on the
    // calendar (isLesson: true) so the user still sees their lesson, but the
    // adaptive scheduler skips it entirely and distributes tasks across the
    // remaining practice days. This is recomputed on every load, so changing
    // the lesson day later immediately re-routes tasks to the other days.
    if (isLesson) {
      map[d] = { items: [], isLesson: true, carryOverCount: 0, warning: null };
      return;
    }

    // --- Carry-over: incomplete tasks from previous days this week ---------
    // These are injected as high-priority items so the student finishes them
    // before new material. We deduplicate by piece+section so a piece with
    // multiple incomplete tasks only carries forward the most recent one.
    // Only show carry-over for today and future days — past days are
    // historical and showing a warning there doesn't help the student.
    const isPastDay = d < todayStr;
    // Whether the student has already submitted a reflection for this day.
    // Used to prevent introducing the next section into a session that's
    // already finished — the next section must appear in the NEXT practice
    // session, not the current one.
    const practicedThisDay = (reflections || []).some(
      (r) => (r.practice_date || '').slice(0, 10) === d && (r.session_minutes || 0) > 0,
    );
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

      // Only schedule a piece from the day it was added forward — no
      // retroactive tasks for days before it existed.
      const pieceStart = pieceStartDate[p.id];
      if (pieceStart && d < pieceStart) return;

      // Event phase for this piece on this day — drives event-aware
      // scheduling. As the event approaches, the planner compresses review
      // intervals, adds run-throughs, and suppresses new intros so the
      // student is performance-ready by the deadline. Computed per-day (not
      // from today) so the phase correctly advances as the simulation walks
      // forward through the week toward the event date.
      const pieceEv = pieceEventPhases[p.id];
      const eventDate = pieceEv?.eventDate;
      const daysToEvent = eventDate ? daysBetween(d, eventDate) : null;
      const evPhase = daysToEvent != null && daysToEvent >= 0
        ? (daysToEvent <= 3 ? 'performance_ready' : daysToEvent <= 14 ? 'polishing' : 'learning')
        : null;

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

      // --- Adaptive section distribution -----------------------------------
      // Instead of a single focus section + one new section per day, every
      // section is a candidate and is distributed across practice days by
      // its reflection-driven priority:
      //   High   → due every practice day (frequent attention)
      //   Medium → due every ~2 days (regular but spaced)
      //   Low    → due every ~3 days while learning; graduated sections move
      //            to spaced review (next_review_date).
      // New (unpracticed) sections are introduced one at a time, paced so we
      // don't introduce one every day, and chosen by priority — not strict
      // numerical order — so the app moves toward whatever needs attention
      // most. A per-piece daily cap keeps one piece from dominating the
      // session. Reflections still drive each section's priority (updated in
      // PracticeMode), so struggling sections become High (more frequent) and
      // comfortable ones drop to Low (less frequent) automatically.
      const cap = Math.min(3, secs.length);
      const pieceDue = [];

      // Graduated sections: spaced review when due.
      secs.forEach((s) => {
        if (carrySeen.has(s.id)) return;
        const times = simTimesPracticed[s.id] || 0;
        if (isGraduated(s, times)) {
          const rd = simNextReview[s.id];
          if (rd && rd <= d) pieceDue.push(makeReviewItem(p, s));
        }
      });

      // Active (non-graduated) sections: due by priority frequency, measured
      // from the last day the section was actually practiced. A section that
      // has been practiced exactly once is ALWAYS due on the next practice day
      // — its required next-day reinforcement — regardless of priority. Only
      // after that review does the reflection-driven spacing take over, so a
      // section never disappears after a single practice.
      secs.forEach((s) => {
        if (carrySeen.has(s.id)) return;
        const times = simTimesPracticed[s.id] || 0;
        if (isGraduated(s, times)) return;
        const last = simLastPracticed[s.id];
        if (last == null) return; // unpracticed — introduced below
        const needsNextDayReview = times === 1 && d > last;
        if (needsNextDayReview || daysBetween(last, d) >= effectiveInterval(s.priority || 'medium', evPhase)) {
          pieceDue.push(makeSectionItem(p, s, recordingTrend(p.id, s.id, recordings) || rec));
        }
      });

      // Introduce a new (unpracticed) section — only once the previously
      // introduced section has been practiced at least once, and only when
      // coverage allows (we don't pile up too many active sections at once,
      // which spaces introductions for pieces with many sections). The next
      // section is NEVER added to today's schedule once the piece has already
      // been worked today — it lands on the next practice day instead,
      // regardless of the reflection. Pick the highest-priority unpracticed
      // section so the app moves toward whatever needs attention most, not
      // strict numerical order.
      const lastIntroSec = simLastIntroducedSection[p.id];
      const lastIntroOk = lastIntroSec == null || (simTimesPracticed[lastIntroSec] || 0) >= 1;
      const activeIntroduced = secs.filter((s) => {
        const t = simTimesPracticed[s.id] || 0;
        return t > 0 && !isGraduated(s, t);
      }).length;
      // For event-linked pieces in the polishing/performance phase, allow more
      // sections to be active simultaneously so they're all introduced and
      // reviewed before the deadline — don't wait until the last few days.
      const coverageLimit = evPhase && evPhase !== 'learning'
        ? Math.min(secs.length, 4)
        : Math.min(4, Math.max(2, Math.ceil(secs.length / 3)));
      const coverageOk = activeIntroduced < coverageLimit;
      const workedToday = d === todayStr && pieceWorkedToday.has(p.id);
      // Don't introduce new sections for a piece in performance-ready mode (its
      // event is within 3 days) — the focus should be on polishing and
      // run-throughs, not learning unfamiliar material.
      const perfReady = evPhase === 'performance_ready';
      if (lastIntroOk && coverageOk && pieceDue.length < cap && !workedToday && !perfReady) {
        const unpracticed = secs
          .filter((s) => (simTimesPracticed[s.id] || 0) === 0 && !isGraduated(s, 0) && !carrySeen.has(s.id))
          .sort((a, b) => priorityRank(b.priority) - priorityRank(a.priority) || secs.indexOf(a) - secs.indexOf(b));
        if (unpracticed.length > 0) {
          const s = unpracticed[0];
          const introItem = makeSectionItem(p, s, recordingTrend(p.id, s.id, recordings) || rec);
          introItem.isIntro = true;
          // The next new section MUST become a real practice item on the next
          // practice day — protect it from being dropped by the minutes budget.
          introItem.required = true;
          pieceDue.push(introItem);
        }
      }

      // For event-linked pieces in the polishing/performance phase, add a full-piece
      // run-through alongside section practice so the student practices performing
      // the entire piece as the deadline approaches. The run-through's weight
      // increases as the event gets closer, so in the final days it takes
      // priority over individual section work — shifting focus from learning to
      // performance consistency and polishing. This is the core "work backward from
      // the event" behavior: the run-through appears more frequently and with higher
      // weight as daysToEvent shrinks, ensuring the student is performance-ready.
      const allGraduated = secs.every((s) => isGraduated(s, simTimesPracticed[s.id] || 0));
      if (evPhase && evPhase !== 'learning' && secs.length > 0 && !allGraduated && !carrySeen.has(p.id)) {
        const rt = makeRunThrough(p, rec, ref);
        if (evPhase === 'performance_ready') {
          rt.weight *= 1.5;
          rt.priority = 'high';
          rt.required = true;
          rt.focus = `Performance run-through — play the full piece as you will on ${eventDate}.`;
        } else {
          rt.weight *= 1.2;
          rt.focus = `Run-through · ${p.title} — prepare for your performance in ${daysToEvent} day${daysToEvent === 1 ? '' : 's'}.`;
        }
        pieceDue.push(rt);
      }

      // Cap sections per piece per day so one piece doesn't overload the
      // session, then add to the global candidate pool (sorted by weight).
      pieceDue.sort((a, b) => b.weight - a.weight);
      pieceDue.slice(0, cap).forEach((item) => candidates.push(item));

      // All sections graduated → add a run-through alongside any due reviews.
      if (allGraduated && !carrySeen.has(p.id)) {
        candidates.push(makeRunThrough(p, rec, ref));
      }
    });

    // --- Manual tasks (scales, arpeggios, warm-ups, etc.) -----------------
    // These recur on every practice day at their latest priority, which is
    // stepped up/down by reflections in PracticeMode — same Easy /
    // Comfortable / Needs Work logic as repertoire sections, but tracked on
    // the PracticeTask itself (no Section entity).
    Object.values(manualTaskLatest).forEach((latest) => {
      if (carrySeen.has(latest.title)) return;
      const priority = latest.priority || 'medium';
      const baseMinutes = latest.estimated_minutes || 10;
      const minutes = priority === 'high' ? baseMinutes + 5 : priority === 'low' ? Math.max(5, baseMinutes - 5) : baseMinutes;
      const weight = priority === 'high' ? 4 : priority === 'medium' ? 3 : 2;
      candidates.push({
        key: latest.title,
        piece_id: null,
        piece_title: null,
        section_id: null,
        title: latest.title,
        focus: latest.focus || '',
        minutes,
        weight,
        priority,
        type: latest.type || 'technique',
      });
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
      // Required items (the next new section introduced on this practice day)
      // are always scheduled — they must become visible practice tasks, not
      // just be identified internally, even when the minutes budget is tight.
      if (item.required && budget > 0) {
        regularItems.push(item);
        budgetUsed += item.minutes;
        continue;
      }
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
        const wasEventDay = events.some((ev) => ev.date === mostRecent);
        if (wasLessonDay || wasEventDay) {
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

    // Simulate: assume practice happens on practice days (today and future),
    // incrementing the simulated counter for sections that were scheduled.
    // Past days are historical (DB already reflects actual practice). Today
    // only increments if the student hasn't actually practiced yet (no
    // reflection with session_minutes > 0 for this date) — otherwise the
    // DB already reflects today's practice and we'd double-count.
    if (isPracticeDay && !isPastDay) {
      if (!practicedThisDay) {
        items.forEach((item) => {
          if (item.section_id && !item.carryOver) {
            // Don't double-count a section the student already practiced today
            // (its DB times_practiced already includes this session).
            if (d === todayStr && sectionsCompletedToday.has(item.section_id)) return;
            simTimesPracticed[item.section_id] = (simTimesPracticed[item.section_id] || 0) + 1;
            simLastPracticed[item.section_id] = d;
            if (item.isIntro) {
              // Record the introduction so future days pace new sections and
              // wait until this one has been practiced before introducing another.
              simLastIntroducedSection[item.piece_id] = item.section_id;
              simLastIntroducedDate[item.piece_id] = d;
            }
            if (item.isReview) {
              // Spaced review practiced → grow interval (assume Easy), schedule next.
              const cur = simReviewInterval[item.section_id] || 1;
              const next = Math.min(Math.max(cur * 2, 2), 21);
              simReviewInterval[item.section_id] = next;
              simNextReview[item.section_id] = addDays(d, next);
            } else {
              // Section graduates in simulation → seed its spaced-review schedule.
              const sd = (sections || []).find((s) => s.id === item.section_id);
              if (sd && sd.priority === 'low' && (simTimesPracticed[item.section_id] || 0) >= 2 && !simNextReview[item.section_id]) {
                simReviewInterval[item.section_id] = 2;
                simNextReview[item.section_id] = addDays(d, 2);
              }
            }
          }
        });
      }
    }
  });
  return map;
}