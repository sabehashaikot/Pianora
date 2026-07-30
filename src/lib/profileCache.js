// Lightweight sessionStorage cache for the current user's profile fields.
// The registration flow writes this right after updateMe so that pages
// loaded immediately after the post-registration redirect still see the
// freshly-saved profile even if their own me() call races the redirect.

export function getCachedProfile() {
  try {
    const raw = sessionStorage.getItem('cadence_profile_cache');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearCachedProfile() {
  try { sessionStorage.removeItem('cadence_profile_cache'); } catch {}
}

// Merge: if me() returned the custom fields, trust it and clear the cache.
// Otherwise, fall back to the cached values so the UI doesn't show defaults.
export function mergeWithCachedProfile(user) {
  if (!user) {
    const cached = getCachedProfile();
    return cached || null;
  }
  if (user.lesson_day || user.username || user.grade) {
    clearCachedProfile();
    return user;
  }
  const cached = getCachedProfile();
  if (cached) {
    return { ...user, ...cached, id: user.id, email: user.email, full_name: user.full_name };
  }
  return user;
}