import { base44 } from '@/api/base44Client';

/**
 * Fetches all user-owned data for export. Called from the Delete Account
 * page and the in-app settings. Returns a plain object suitable for
 * JSON.stringify / file download.
 */
export async function fetchAllUserData() {
  const [pieces, sections, tasks, reflections, recordings, goals, volunteerLogs, communityEvents, user] = await Promise.all([
    base44.entities.Piece.list('-created_date', 500).catch(() => []),
    base44.entities.Section.list('-created_date', 500).catch(() => []),
    base44.entities.PracticeTask.list('-assigned_date', 500).catch(() => []),
    base44.entities.Reflection.list('-created_date', 500).catch(() => []),
    base44.entities.Recording.list('-recorded_date', 500).catch(() => []),
    base44.entities.Goal.list('-created_date', 500).catch(() => []),
    base44.entities.VolunteerLog.list('-created_date', 500).catch(() => []),
    base44.entities.CommunityEvent.list('-created_date', 500).catch(() => []),
    base44.auth.me().catch(() => null),
  ]);

  return {
    exported_at: new Date().toISOString(),
    app: 'Pianora',
    profile: user
      ? {
          username: user.username ?? null,
          email: user.email ?? null,
          grade: user.grade ?? null,
          years_playing: user.years_playing ?? null,
          skill_level: user.skill_level ?? null,
          lesson_day: user.lesson_day ?? null,
          daily_practice_minutes: user.daily_practice_minutes ?? null,
          practice_days: user.practice_days ?? null,
          primary_goal: user.primary_goal ?? null,
          takes_lessons: user.takes_lessons ?? null,
          avatar_url: user.avatar_url ?? null,
          theme: user.theme ?? null,
        }
      : null,
    pieces: pieces || [],
    sections: sections || [],
    practice_tasks: tasks || [],
    reflections: reflections || [],
    recordings: recordings || [],
    goals: goals || [],
    volunteer_logs: volunteerLogs || [],
    community_events: communityEvents || [],
  };
}

/**
 * Triggers a browser download of the user's data as a JSON file.
 */
export async function downloadUserData() {
  const data = await fetchAllUserData();
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pianora-data-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}