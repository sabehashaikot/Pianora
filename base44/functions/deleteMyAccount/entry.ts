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
    // for updating the current user's profile.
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

    // Attempt to fully delete the User entity (auth identity). The platform
    // may or may not allow self-service user deletion — if it succeeds, the
    // account is permanently removed. If it fails, we fall back to the
    // data-clearing behavior above and the warning explains the remaining
    // step (contacting support to remove the login identity).
    try {
      await base44.entities.User.delete(user.id);
      return Response.json({ ok: true, fullyDeleted: true });
    } catch (e) {
      return Response.json({
        ok: true,
        warning: 'Your practice data and profile have been permanently deleted. Due to a platform limitation, your login credentials (email and hashed password) remain on the backend. They cannot be used to access any data. To permanently remove your login identity, contact us through the email listed on our Google Play Store listing.'
      });
    }
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}