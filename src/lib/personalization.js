/**
 * Cadence Personalization Engine
 *
 * Uses the user's primary goal + upcoming events to shape practice
 * recommendations across the planner, dashboard, and reminders.
 */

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

// --- Master personalization object ------------------------------------------

export function getPersonalization(user, goals) {
  const goalProfile = getGoalProfile(user?.primary_goal);
  const nearestEvent = getNearestEvent(goals);
  let phase = null;
  let dl = null;
  if (nearestEvent?.target_date) {
    dl = daysUntil(nearestEvent.target_date);
    phase = getEventPhase(dl);
  }
  const phaseConfig = phase ? PHASE_CONFIG[phase] : null;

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
  const { phaseConfig, goal } = personalization;
  const runThroughBoost = phaseConfig?.runThroughBoost ?? 1;
  const sectionBoost = phaseConfig?.sectionBoost ?? 1;
  const phaseKey = personalization.phase || 'default';
  const goalHint = goal.focusHints?.[0];

  return pool.map((item) => {
    const isRunThrough = !item.section_id;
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

export function adjustedSlots(baseSlots, isPracticeDay, isLesson, personalization) {
  if (isLesson) return 0;
  if (!isPracticeDay) return 0;
  let slots = baseSlots;
  if (personalization?.phaseConfig?.slotAdjust) {
    slots = Math.max(1, baseSlots + personalization.phaseConfig.slotAdjust);
  }
  if (personalization?.streakMode) {
    slots = Math.max(1, slots); // consistency mode: always at least 1 achievable item
  }
  return slots;
}