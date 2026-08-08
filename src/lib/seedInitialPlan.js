import { base44 } from '@/api/base44Client';
import { todayDateStr, addDays } from './practiceUtils';
import { buildWeekPlan } from './weekPlan';
import { getPersonalization } from './personalization';

// Generates the user's first personalized weekly practice plan from the
// information they entered during onboarding (practice days, daily minutes,
// pieces, performance dates, goal). Today's tasks are persisted so Practice
// Mode has real tasks to show immediately; the rest of the week is live-derived
// by buildWeekPlan every time the Planner loads — so it stays in sync as the
// student practices, submits reflections, or edits their repertoire.
export async function seedInitialWeekPlan(profile, pieces, sections = [], goals = []) {
  const today = todayDateStr();
  const [y, m, d] = today.split('-').map(Number);
  const weekStart = addDays(today, -new Date(Date.UTC(y, m - 1, d)).getUTCDay());

  const personalization = getPersonalization(profile, goals, pieces);
  const plan = buildWeekPlan(
    weekStart,
    pieces,
    sections,
    [], // no prior tasks — fresh start
    [], // no prior reflections
    profile?.lesson_day || null,
    profile?.practice_days || [],
    profile?.daily_practice_minutes || '',
    personalization,
    undefined,
    profile?.created_date || null,
  );

  // Persist today's tasks so Practice Mode shows the first personalized plan
  // instead of an empty screen. Future days are derived live by the Planner.
  const todayPlan = plan[today] || { items: [] };
  const created = [];
  for (const item of todayPlan.items) {
    try {
      const task = await base44.entities.PracticeTask.create({
        title: item.title,
        piece_id: item.piece_id || null,
        piece_title: item.piece_title || null,
        section_id: item.section_id || null,
        focus: item.focus || '',
        assigned_date: today,
        estimated_minutes: item.minutes || 10,
        priority: item.priority || 'medium',
        type: item.piece_id ? 'piece' : 'technique',
        completed: false,
      });
      created.push(task);
    } catch {}
  }
  return created;
}

// Backwards-compatible alias.
export const seedTodayPracticeTasks = seedInitialWeekPlan;