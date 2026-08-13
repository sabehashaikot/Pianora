import { useEffect } from 'react';
import { useTheme } from 'next-themes';
import { useAuth } from '@/lib/AuthContext';

/**
 * Syncs the user's saved theme preference from their account to next-themes.
 * When a user logs in, their saved `theme` field is applied automatically.
 * When no preference is saved, the current theme (localStorage / system) is kept.
 * Returns null — this is a side-effect-only component.
 */
export default function ThemeSync() {
  const { user } = useAuth();
  const { setTheme } = useTheme();

  useEffect(() => {
    if (user?.theme) {
      setTheme(user.theme);
    }
  }, [user?.theme, setTheme]);

  return null;
}