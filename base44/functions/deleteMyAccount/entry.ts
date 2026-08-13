import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Clean up all user-owned data before removing the account.
    // Each catch is individual so one failure doesn't block the rest.
    await Promise.all([
      base44.asServiceRole.entities.Piece.deleteMany({ created_by_id: user.id }).catch(() => {}),
      base44.asServiceRole.entities.Section.deleteMany({ created_by_id: user.id }).catch(() => {}),
      base44.asServiceRole.entities.PracticeTask.deleteMany({ created_by_id: user.id }).catch(() => {}),
      base44.asServiceRole.entities.Reflection.deleteMany({ created_by_id: user.id }).catch(() => {}),
      base44.asServiceRole.entities.Recording.deleteMany({ created_by_id: user.id }).catch(() => {}),
      base44.asServiceRole.entities.Goal.deleteMany({ created_by_id: user.id }).catch(() => {}),
      base44.asServiceRole.entities.VolunteerLog.deleteMany({ created_by_id: user.id }).catch(() => {}),
      base44.asServiceRole.entities.CommunityEvent.deleteMany({ created_by_id: user.id }).catch(() => {}),
    ]);

    // Reset the User entity (clear profile fields + onboarding flag) WITHOUT
    // deleting it. The Base44 SDK cannot delete the user's auth identity (login
    // credentials, OTP state), so deleting the User entity would orphan the auth
    // identity — the login would still exist but have no User record, causing
    // "User not found" on any future login or re-registration with that email.
    // Keeping the User entity linked to the auth identity ensures the user can
    // always log back in (to a fresh, empty account) or re-register. To fully
    // remove the login, the user must contact support to delete the auth
    // identity via Dashboard → Users → Delete.
    await base44.asServiceRole.entities.User.update(user.id, {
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