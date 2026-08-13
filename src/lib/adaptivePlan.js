/**
 * Adaptive plan — the single source of truth Cadence's pages read from.
 *
 * buildTodayPlan() derives today's practice live from the user's current
 * repertoire, schedule, recordings, reflections, and completion history.
 * Because it's recomputed every time a page loads, every meaningful change
 * (a new piece, a missed session, a recording showing a passage still needs
 * work, a changed practice day) automatically reshapes the plan — no manual
 * regeneration required. Past completed sessions are preserved as history.
 */
import { base44 } from '@/api/base44Client';
import { todayDateStr, addDays } from './practiceUtils';
import { buildWeekPlan } from './weekPlan';
import { getPersonalization, getEventDayMap } from './personalization';
import { mergeWithCachedProfile } from './profileCache';

export async function loadPracticeData() {
  const [pieces, sections, tasks, reflections, recordings, goals, me] = await Promise.all([
    base44.entities.Piece.list('-created_date', 100),
    base44.entities.Section.list('-created_date', 200),
    base44.entities.PracticeTask.list('-assigned_date', 300),
    base44.entities.Reflection.list('-created_date', 200),
    base44.entities.Recording.list('-recorded_date', 100),
    base44.entities.Goal.list('-created_date', 100),
    base44.auth.me().catch(() => null),
  ]);
  const profile = me ? mergeWithCachedProfile(me) : null;
  return {
    pieces: pieces || [],
    sections: sections || [],
    tasks: tasks || [],
    reflections: reflections || [],
    recordings: recordings || [],
    goals: goals || [],
    profile,
  };
}

export function buildTodayPlan(data) {
  const { pieces, sections, tasks, reflections, recordings, goals, profile } = data;
  const today = todayDateStr();
  const [y, m, d] = today.split('-').map(Number);
  const weekStart = addDays(today, -new Date(Date.UTC(y, m - 1, d)).getUTCDay());

  const personalization = getPersonalization(profile, goals, pieces);
  const eventDates = getEventDayMap(pieces, goals);
  const weekPlan = buildWeekPlan(
    weekStart,
    pieces,
    sections,
    tasks,
    reflections,
    profile?.lesson_day || null,
    profile?.practice_days || [],
    profile?.daily_practice_minutes || '',
    personalization,
    recordings,
    profile?.created_date || null,
    eventDates,
  );

  const sel = weekPlan[today] || { items: [], isLesson: false };

  // Event day (recital/competition) — no practice tasks, just the event.
  if (sel.isEvent) {
    return {
      items: [],
      remaining: [],
      done: [],
      totalMin: 0,
      personalization,
      carryOverCount: 0,
      warning: null,
      hasPieces: pieces.length > 0,
      hasPlan: pieces.length > 0,
      isEventDay: true,
      eventType: sel.eventType,
    };
  }

  const persistedToday = (tasks || []).filter((t) => (t.assigned_date || '').slice(0, 10) === today);

  const items = [];
  const covered = new Set();

  if (sel.isLesson) {
    items.push({
      key: 'lesson',
      type: 'lesson',
      title: 'Piano lesson',
      piece_title: '',
      focus: 'Review new material with your teacher and note feedback to apply this week.',
      minutes: 30,
      priority: 'medium',
      completed: false,
      toggleable: false,
    });
  }

  // Add ALL persisted tasks for today first — including manually added
  // non-repertoire tasks (scales, exercises, sight-reading, etc.) that
  // don't correspond to a suggested item. Without this, tasks added via
  // the Planner's "Add task" button would be invisible in Practice Mode.
  persistedToday.forEach((t) => {
    const k = t.section_id || t.piece_id || t.title;
    covered.add(k);
    items.push({
      key: 'task:' + t.id,
      persistedId: t.id,
      carryOverTaskId: null,
      type: t.type || (t.piece_id ? 'piece' : 'technique'),
      title: t.title,
      piece_id: t.piece_id || null,
      piece_title: t.piece_title || '',
      section_id: t.section_id || null,
      focus: t.focus || '',
      minutes: t.estimated_minutes || 10,
      priority: t.priority || 'medium',
      completed: !!t.completed,
      toggleable: true,
    });
  });

  // Then add suggested items from the adaptive planner that aren't
  // already covered by a persisted task.
  sel.items.forEach((it) => {
    if (covered.has(it.key)) return;
    const match = persistedToday.find((t) => (t.section_id || t.piece_id || t.title) === it.key);
    items.push({
      key: 'sugg:' + it.key,
      sugg: it,
      persistedId: match?.id || null,
      carryOverTaskId: it.carryOverTaskId || null,
      type: it.piece_id ? 'piece' : 'technique',
      title: it.title,
      piece_id: it.piece_id || null,
      piece_title: it.piece_title || '',
      section_id: it.section_id || null,
      focus: it.focus,
      minutes: it.minutes,
      priority: it.priority || 'medium',
      completed: !!match?.completed,
      toggleable: true,
    });
  });

  const remaining = items.filter((i) => !i.completed && i.toggleable);
  const done = items.filter((i) => i.completed);
  const totalMin = remaining.reduce((s, i) => s + (i.minutes || 0), 0);

  return {
    items,
    remaining,
    done,
    totalMin,
    personalization,
    carryOverCount: sel.carryOverCount || 0,
    warning: sel.warning || null,
    hasPieces: pieces.length > 0,
    hasPlan: pieces.length > 0,
  };
}