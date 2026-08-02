import { base44 } from '@/api/base44Client';
import { todayDateStr, addDays } from './practiceUtils';
import { buildWeekPlan } from './weekPlan';
import { getPersonalization } from './personalization';

// Computes today's personalized practice plan from the user's pieces/sections
// and persists it as PracticeTask records so Practice Mode has real tasks to show.
// Used by onboarding so a brand-new user never lands on an empty "All done" screen.
export async function seedTodayPracticeTasks(profile, pieces, sections = [], goals = []) {
  const today = todayDateStr();
  const [y, m, d] = today.split('-').map(Number);
  const weekStart = addDays(today, -new Date(Date.UTC(y, m - 1, d)).getUTCDay());

  const personalization = getPersonalization(profile, goals, pieces);
  const plan = buildWeekPlan(
    weekStart,
    pieces,
    sections,
    [], // no prior tasks
    [], // no prior reflections
    profile?.lesson_day || null,
    profile?.practice_days || [],
    profile?.daily_practice_minutes || '',
    personalization,
  );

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
        priority: 'medium',
        type: item.piece_id ? 'piece' : 'technique',
        completed: false,
      });
      created.push(task);
    } catch {}
  }
  return created;
}