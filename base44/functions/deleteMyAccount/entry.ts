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

    // Delete the User entity record. NOTE: This does NOT delete the user's
    // auth identity (login credentials, OTP state) in the Base44 auth provider.
    // The SDK has no method to do that — it can only be done via Dashboard →
    // Users → Delete. Without that step, re-registering with the same email
    // will fail with "User not found" because the auth identity exists but
    // has no associated User entity.
    await base44.asServiceRole.entities.User.delete(user.id);

    return Response.json({
      ok: true,
      warning: 'Your data and profile have been removed. However, your login credentials are managed by the auth provider and cannot be deleted programmatically. Please contact support to fully remove your login — otherwise you will not be able to re-register with this email.'
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}