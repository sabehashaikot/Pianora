import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';

export default function ProtectedGate() {
  const { isLoadingAuth, isLoadingPublicSettings, authError, isAuthenticated, navigateToLogin } = useAuth();

  // Redirect to the custom /login page when auth is missing or required.
  // Using useEffect (not during render) prevents double-fire in React 18.
  useEffect(() => {
    if (isLoadingAuth || isLoadingPublicSettings) return;
    if (authError?.type === 'auth_required' || (!authError && !isAuthenticated)) {
      navigateToLogin();
    }
  }, [isLoadingAuth, isLoadingPublicSettings, authError, isAuthenticated, navigateToLogin]);

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-secondary border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  if (authError?.type === 'user_not_registered') {
    return <UserNotRegisteredError />;
  }

  if (authError?.type === 'auth_required' || !isAuthenticated) {
    return null;
  }

  return <Outlet />;
}