/**
 * Cadence Personalization Engine
 *
 * Uses the user's primary goal + upcoming events to shape practice
 * recommendations across the planner, dashboard, and reminders.
 */

import { linkedPieceIds } from './pieceEvent';

// Normalizes any date string to YYYY-MM-DD format. Handles M/D/YY,
// M/D/YYYY, ISO timestamps, and other formats the Date constructor can parse.
// This prevents events with non-standard date formats (e.g. "8/23/26" entered
// via a text input) from being silently filtered out as past events or failing to
// match the calendar's YYYY-MM-DD date strings.
function normalizeDate(dateStr) {
  if (!dateStr) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) return dateStr.slice(0, 10);
  const mdy = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (mdy) {
    const month = mdy[1].padStart(2, '0');
    const day = mdy[2].padStart(2, '0');
    const year = mdy[3].length === 2 ? `20${mdy[3]}` : mdy[3];
    return `${year}-${month}-${day}`;
  }
  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  return dateStr;
}

// --- Goal profiles -----------------------------------------------------------

export const GOAL_PROFILES = {
  'Prepare for a Competition': {
    label: 'Competition Prep',
    emphasis: 'consistency, polishing, mock performances, and technical accuracy',
    headline: 'Competition mode — every rep counts',
    taskTypeWeights: { technique: 1.3, piece: 1.1, performance: 1.3, sight_reading: 0.9, theory: 0.8 },
    focusHints: ['Aim for consistent tempo and even articulation.', 'Record mock run-throughs to build pressure tolerance.'],
    tips: [
      'Practice performing under pressure — record mock run-throughs regularly.',
      'Aim for consistent tempo and even articulation across every passage.',
      'Polish difficult spots slowly before stitching them into full run-throughs.',
    ],
    streakMode: false,
  },
  'Prepare for a Recital': {
    label: 'Recital Prep',
    emphasis: 'memorization, musical expression, and stage confidence',
    headline: 'Recital mode — play with expression',
    taskTypeWeights: { piece: 1.2, performance: 1.3, technique: 1.0, sight_reading: 0.9, theory: 0.8 },
    focusHints: ['Practice passages from memory in small chunks.', 'Shape dynamics and phrasing to make each piece sing.'],
    tips: [
      'Memorize passages in small chunks and test yourself from memory.',
      'Focus on dynamic shaping and phrasing to make each piece sing.',
      'Practice performing start-to-finish without stopping to build confidence.',
    ],
    streakMode: false,
  },
  'Prepare for a Piano Exam': {
    label: 'Exam Prep',
    emphasis: 'technique, scales, sight reading, and exam preparation',
    headline: 'Exam mode — build all-round readiness',
    taskTypeWeights: { technique: 1.4, sight_reading: 1.3, theory: 1.2, piece: 1.1, performance: 1.0 },
    focusHints: ['Warm up with scales and arpeggios every session.', 'Sight-read a new short piece daily to build quick-reading reflexes.'],
    tips: [
      'Warm up with scales and arpeggios every session — exam boards reward fluency.',
      'Sight-read a new short piece daily to build quick-reading reflexes.',
      'Review theory concepts that commonly appear on your exam.',
    ],
    streakMode: false,
  },
  'Improve Technique': {
    label: 'Technique Focus',
    emphasis: 'technical exercises and targeted practice',
    headline: 'Technique mode — build strong fundamentals',
    taskTypeWeights: { technique: 1.5, piece: 1.1, sight_reading: 1.0, theory: 0.9, performance: 0.8 },
    focusHints: ['Start every session with focused technical exercises.', 'Work slowly with a metronome for even, controlled fingers.'],
    tips: [
      'Start every session with focused technical exercises (Hanon, scales, etc.).',
      'Work slowly with a metronome to develop even, controlled fingers.',
      'Target the specific technique each piece demands.',
    ],
    streakMode: false,
  },
  'Build a Consistent Practice Habit': {
    label: 'Consistency',
    emphasis: 'achievable daily goals, reminders, and streaks',
    headline: 'Consistency mode — small steps, every day',
    taskTypeWeights: { piece: 1.2, technique: 1.0, sight_reading: 0.9, theory: 0.9, performance: 0.8 },
    focusHints: ['Even 15 focused minutes counts — showing up is the win.', 'Keep your streak alive — short sessions beat skipped ones.'],
    tips: [
      'Even 15 focused minutes counts — showing up is the win.',
      'Set a daily practice reminder at the same time.',
      "Keep your streak alive — short sessions beat skipped ones.",
    ],
    streakMode: true,
  },
  'Learn Piano for Fun': {
    label: 'Play for Fun',
    emphasis: 'a relaxed and flexible practice schedule',
    headline: 'Fun mode — enjoy the music',
    taskTypeWeights: { piece: 1.3, sight_reading: 1.0, technique: 0.8, theory: 0.7, performance: 0.9 },
    focusHints: ['Pick pieces you genuinely love — motivation makes practice easy.', 'Explore new styles and genres to keep things fresh.'],
    tips: [
      'Pick pieces you genuinely love — motivation makes practice easy.',
      'Explore new styles and genres to keep things fresh.',
      'No pressure: skip a day guilt-free and come back when inspired.',
    ],
    streakMode: false,
  },
};

export const DEFAULT_GOAL_PROFILE = {
  label: 'Balanced Practice',
  emphasis: 'steady, well-rounded progress',
  headline: 'Keep up the great work',
  taskTypeWeights: { technique: 1, piece: 1, sight_reading: 1, theory: 1, performance: 1 },
  focusHints: [],
  tips: [
    'Set a small goal for each practice session.',
    'Warm up before diving into your pieces.',
  ],
  streakMode: false,
};

export function getGoalProfile(primaryGoal) {
  return GOAL_PROFILES[primaryGoal] || DEFAULT_GOAL_PROFILE;
}

// --- Event-phase logic -------------------------------------------------------

export function daysUntil(targetDateStr) {
  if (!targetDateStr) return null;
  targetDateStr = normalizeDate(targetDateStr);
  const now = new Date();
  const todayMid = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const [y, m, d] = targetDateStr.split('-').map(Number);
  if (!y || !m || !d) return null;
  const target = new Date(Date.UTC(y, m - 1, d));
  return Math.round((target - todayMid) / 86400000);
}

export function getEventPhase(daysLeft) {
  if (daysLeft == null || daysLeft < 0) return null;
  if (daysLeft <= 3) return 'performance_ready';
  if (daysLeft <= 14) return 'polishing';
  return 'learning';
}

const PHASE_CONFIG = {
  learning: {
    label: 'Learning phase',
    note: 'Focus on mastering difficult passages and building familiarity.',
    runThroughBoost: 0.7,
    sectionBoost: 1.3,
    slotAdjust: 0,
    focusHints: ['Break difficult passages into small chunks.', 'Practice slowly and accurately before speeding up.'],
  },
  polishing: {
    label: 'Polishing phase',
    note: 'Shift toward polishing, memorization, and tempo consistency.',
    runThroughBoost: 1.3,
    sectionBoost: 1.0,
    slotAdjust: 0,
    focusHints: ['Aim for consistent tempo across the whole piece.', 'Record run-throughs and listen back critically.'],
  },
  performance_ready: {
    label: 'Performance readiness',
    note: 'Reduce heavy learning — prioritize confidence and full run-throughs.',
    runThroughBoost: 1.6,
    sectionBoost: 0.6,
    slotAdjust: -1,
    focusHints: ['Do full start-to-finish run-throughs without stopping.', 'Simulate performance conditions — record yourself under pressure.'],
  },
};

export function getNearestEvent(goals) {
  const active = (goals || []).filter((g) => g.status === 'active' && g.target_date);
  if (!active.length) return null;
  active.sort((a, b) => a.target_date.localeCompare(b.target_date));
  const nowStr = new Date().toISOString().slice(0, 10);
  const future = active.filter((g) => g.target_date >= nowStr);
  return future[0] || active[0];
}

// --- Upcoming events (pieces + goals) ---------------------------------------

export const EVENT_META = {
  Competition: { emoji: '🏆', label: 'Competition' },
  Recital: { emoji: '🎵', label: 'Recital' },
  'Piano Exam': { emoji: '📝', label: 'Piano Exam' },
  Performance: { emoji: '🎤', label: 'Performance' },
  'Personal Learning': { emoji: '🎼', label: 'Personal Learning' },
  competition: { emoji: '🏆', label: 'Competition' },
  recital: { emoji: '🎵', label: 'Recital' },
  audition: { emoji: '📝', label: 'Audition' },
  milestone: { emoji: '🎯', label: 'Milestone' },
  exam: { emoji: '📝', label: 'Piano Exam' },
  performance: { emoji: '🎤', label: 'Performance' },
};

// Event-day messages shown instead of practice tasks on the day of a performance.
export const EVENT_DAY_MESSAGES = {
  recital: { emoji: '🎹', title: 'Today is your recital!', message: "You've prepared for this moment — good luck! Take a deep breath, trust your preparation, and enjoy performing. 💜" },
  competition: { emoji: '🏆', title: 'Today is your competition!', message: "Good luck! Trust your preparation, stay focused, and do your best. You've got this! 🎹" },
  exam: { emoji: '📝', title: 'Today is your exam!', message: "You've got this! Trust your preparation, stay calm, and play your best. Good luck! 🎹" },
  audition: { emoji: '🎭', title: 'Today is your audition!', message: "Break a leg! Trust your preparation and show them what you can do. 🎹" },
  performance: { emoji: '🎤', title: 'Today is your performance!', message: "You've prepared for this moment — go out there and share your music. Enjoy every minute! 💜" },
  milestone: { emoji: '🎯', title: 'Today is your milestone!', message: "You've reached a milestone! Celebrate your progress and keep making music. 🎹" },
};

export function normalizeEventType(type) {
  const t = (type || '').toLowerCase();
  if (t === 'piano exam' || t === 'exam') return 'exam';
  return EVENT_DAY_MESSAGES[t] ? t : 'performance';
}

export function getEventDayMessage(event) {
  const key = normalizeEventType(event?.type);
  return EVENT_DAY_MESSAGES[key] || EVENT_DAY_MESSAGES.performance;
}

// Builds a sorted list of upcoming events from pieces (which store their own
// goal + performance_date) and standalone Goal records. Used everywhere a
// countdown or nearest-event is needed so the whole app stays in sync.
export function getUpcomingEvents(pieces, goals) {
  // Use the user's local calendar date (not UTC) so an event scheduled for
  // "today" isn't filtered out in timezones west of UTC — the planner and
  // calendar all work in local dates, so the events list must too.
  const _now = new Date();
  const nowStr = `${_now.getFullYear()}-${String(_now.getMonth() + 1).padStart(2, '0')}-${String(_now.getDate()).padStart(2, '0')}`;
  const linked = linkedPieceIds(goals);
  const events = [];
  for (const p of pieces || []) {
    // Skip pieces already linked to a named Goal event so we never show a
    // duplicate — the Goal event is the single source of truth for the date.
    if (p.goal && p.goal !== 'Personal Learning' && p.performance_date && !linked.has(p.id)) {
      events.push({ title: p.title, date: normalizeDate(p.performance_date), type: p.goal, sourceId: p.id, sourceType: 'piece', piece_ids: [] });
    }
  }
  for (const g of goals || []) {
    if (g.status !== 'completed' && g.target_date) {
      events.push({
        title: g.title,
        date: normalizeDate(g.target_date),
        type: g.type,
        sourceId: g.id,
        sourceType: 'goal',
        piece_ids: Array.isArray(g.piece_ids) && g.piece_ids.length ? g.piece_ids : (g.piece_id ? [g.piece_id] : []),
      });
    }
  }
  // Dedupe by title + date so a piece and a matching Goal record (e.g. from
  // older onboarding runs) never render as two separate event cards.
  const seen = new Set();
  const deduped = [];
  for (const e of events) {
    if (e.date < nowStr) continue;
    const key = `${e.title}|${e.date}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(e);
  }
  return deduped.sort((a, b) => a.date.localeCompare(b.date));
}

// --- Master personalization object ------------------------------------------

export function getPersonalization(user, goals, pieces) {
  const goalProfile = getGoalProfile(user?.primary_goal);
  const events = getUpcomingEvents(pieces, goals);
  const nearestEvent = events[0] || null;
  let phase = null;
  let dl = null;
  if (nearestEvent?.date) {
    dl = daysUntil(nearestEvent.date);
    phase = getEventPhase(dl);
  }
  const phaseConfig = phase ? PHASE_CONFIG[phase] : null;

  // Per-piece event phases: for each piece linked to an event, track the
  // nearest event's phase so the planner can prioritize that piece toward
  // readiness (learning → polishing → performance-ready) as its event approaches.
  // This is per-piece so a piece linked to a later event isn't pushed into
  // performance-ready mode by a nearer, unrelated event.
  const pieceEventPhases = {};
  for (const ev of events) {
    const evDl = daysUntil(ev.date);
    const evPhase = getEventPhase(evDl);
    const ids = Array.isArray(ev.piece_ids) && ev.piece_ids.length ? ev.piece_ids : (ev.piece_id ? [ev.piece_id] : []);
    for (const pid of ids) {
      const existing = pieceEventPhases[pid];
      if (!existing || (evDl != null && (existing.daysUntil == null || evDl < existing.daysUntil))) {
        pieceEventPhases[pid] = { phase: evPhase, daysUntil: evDl, eventDate: ev.date };
      }
    }
  }

  const taskTypeWeights = { ...goalProfile.taskTypeWeights };
  if (phaseConfig) {
    for (const k in taskTypeWeights) {
      taskTypeWeights[k] = (taskTypeWeights[k] || 1);
    }
  }

  const tips = phaseConfig
    ? [...goalProfile.tips.slice(0, 2), ...phaseConfig.focusHints.slice(0, 1)]
    : goalProfile.tips;

  return {
    goal: goalProfile,
    phase,
    phaseConfig,
    daysUntilEvent: dl,
    nearestEvent,
    events,
    pieceEventPhases,
    taskTypeWeights,
    headline: phaseConfig
      ? `${goalProfile.headline} · ${phaseConfig.label}`
      : goalProfile.headline,
    emphasis: goalProfile.emphasis,
    streakMode: goalProfile.streakMode,
    tips,
  };
}

// --- Pool reweighting --------------------------------------------------------

const RUN_THROUGH_FOCUS = {
  learning: 'Slow, accurate study of tricky spots before stitching together.',
  polishing: 'Polishing pass — aim for consistent tempo and expressive phrasing.',
  performance_ready: 'Full performance run-through — simulate stage conditions, no stopping.',
};

/**
 * Adjusts pool items' weight and focus text based on personalization.
 * - Run-through items (section_id === null) get boosted in polishing/performance phases.
 * - Section items get boosted in the learning phase.
 * - Focus text is enriched with goal- and phase-specific guidance.
 */
export function personalizePool(pool, personalization) {
  if (!personalization) return pool;
  const { phaseConfig, goal, pieceEventPhases } = personalization;
  const globalRunThroughBoost = phaseConfig?.runThroughBoost ?? 1;
  const globalSectionBoost = phaseConfig?.sectionBoost ?? 1;
  const globalPhaseKey = personalization.phase || 'default';
  const goalHint = goal.focusHints?.[0];

  return pool.map((item) => {
    const isRunThrough = !item.section_id;
    // Resolve the phase for this item's piece: a per-piece event phase takes
    // precedence over the global nearest-event phase, so a piece linked to a later
    // event isn't pushed into performance-ready mode by a nearer, unrelated event.
    // Pieces without their own event fall back to the global phase.
    const pp = item.piece_id ? pieceEventPhases?.[item.piece_id] : null;
    let runThroughBoost = globalRunThroughBoost;
    let sectionBoost = globalSectionBoost;
    let phaseKey = globalPhaseKey;
    if (pp?.phase && PHASE_CONFIG[pp.phase]) {
      runThroughBoost = PHASE_CONFIG[pp.phase].runThroughBoost;
      sectionBoost = PHASE_CONFIG[pp.phase].sectionBoost;
      phaseKey = pp.phase;
    }
    let w = item.weight * (isRunThrough ? runThroughBoost : sectionBoost);

    let focus = item.focus;
    if (isRunThrough && RUN_THROUGH_FOCUS[phaseKey]) {
      focus = RUN_THROUGH_FOCUS[phaseKey];
    } else if (goalHint) {
      focus = `${item.focus} · ${goalHint}`;
    }

    return { ...item, weight: w, focus };
  });
}

// --- Slot adjustment ---------------------------------------------------------

export function adjustedBudget(baseBudget, isPracticeDay, isLesson, personalization) {
  if (isLesson) return 0;
  if (!isPracticeDay) return 0;
  let budget = baseBudget;
  if (personalization?.phaseConfig?.slotAdjust) {
    budget = Math.max(15, budget + personalization.phaseConfig.slotAdjust * 15);
  }
  if (personalization?.streakMode) {
    budget = Math.max(15, budget); // consistency mode: always at least 15 achievable minutes
  }
  return budget;
}