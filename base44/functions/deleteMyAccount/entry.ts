import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Clean up all user-owned data. User-scoped calls respect RLS, which
    // allows each user to delete their own records.
    await Promise.all([
      base44.entities.Piece.deleteMany({ created_by_id: user.id }).catch(() => {}),
      base44.entities.Section.deleteMany({ created_by_id: user.id }).catch(() => {}),
      base44.entities.PracticeTask.deleteMany({ created_by_id: user.id }).catch(() => {}),
      base44.entities.Reflection.deleteMany({ created_by_id: user.id }).catch(() => {}),
      base44.entities.Recording.deleteMany({ created_by_id: user.id }).catch(() => {}),
      base44.entities.Goal.deleteMany({ created_by_id: user.id }).catch(() => {}),
      base44.entities.VolunteerLog.deleteMany({ created_by_id: user.id }).catch(() => {}),
      base44.entities.CommunityEvent.deleteMany({ created_by_id: user.id }).catch(() => {}),
    ]);

    // Reset the User entity profile fields via updateMe — the intended API
    // for updating the current user's profile. The auth identity (login
    // credentials) is not deleted, so the user can log back in with the same
    // email to start fresh, or contact support to permanently remove the
    // login via Dashboard → Users → Delete.
    await base44.auth.updateMe({
      username: null,
      grade: null,
      years_playing: null,
      skill_level: null,
      lesson_day: null,
      avatar_url: null,
      onboarding_completed: null,
      theme: null,
    });

    return Response.json({
      ok: true,
      warning: 'Your practice data and profile have been cleared. Your login credentials remain — you can log back in with the same email to start fresh, or contact support to permanently remove your login.'
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}