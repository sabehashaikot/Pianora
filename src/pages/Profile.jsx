import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { ChevronRight, LogOut, Trash2, Pencil, Settings } from 'lucide-react';
import PracticeProfileCard from '@/components/PracticeProfileCard';
import { mergeWithCachedProfile } from '@/lib/profileCache';
import { Image } from '@/components/ui/image';
import EditProfileModal from '@/components/profile/EditProfileModal';
import AccountSettingsModal from '@/components/profile/AccountSettingsModal';
import { useAuth } from '@/lib/AuthContext';

export default function Profile() {
  const { refreshUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const modal = searchParams.get('modal');
  const showEditProfile = modal === 'editProfile';
  const showAccountSettings = modal === 'accountSettings';
  const setShowEditProfile = (v) => v ? setSearchParams({ modal: 'editProfile' }) : setSearchParams({}, { replace: true });
  const setShowAccountSettings = (v) => v ? setSearchParams({ modal: 'accountSettings' }) : setSearchParams({}, { replace: true });
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    (async () => {
      let u;
      try { u = await base44.auth.me(); } catch { u = null; }
      setUser(mergeWithCachedProfile(u));
      setLoading(false);
    })();
  }, []);

  // Clear the session locally and go to /login directly. base44.auth.logout()
  // redirects to a server-side logout endpoint that hangs when appBaseUrl is
  // not configured — leaving the preview stuck on a blank page instead of the
  // login screen. Mirrors the approach already used in Register.jsx.
  const clearSessionAndGoToLogin = () => {
    try {
      localStorage.removeItem('base44_access_token');
      localStorage.removeItem('token');
    } catch {}
    window.location.href = '/login';
  };

  const handleLogout = () => { clearSessionAndGoToLogin(); };

  const handleDelete = async () => {
    if (!confirm('Delete your account? This removes your profile and practice data. Your login credentials will remain — contact support to fully remove your account.')) return;
    setDeleting(true);
    try {
      const res = await base44.functions.invoke('deleteMyAccount', {});
      if (res?.data?.warning) {
        alert(res.data.warning);
      }
      clearSessionAndGoToLogin();
    } catch (e) {
      setDeleting(false);
      const msg = e?.data?.error || e?.message || 'Could not delete account. Please try again or contact support.';
      alert(msg);
    }
  };

  if (loading) {
    return <div className="pt-20 flex justify-center"><div className="w-8 h-8 border-4 border-secondary border-t-primary rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6 pt-2 animate-in">
      {/* Header */}
      <div className="card p-5 text-center bg-gradient-to-br from-primary/8 to-transparent relative">
        <button
          onClick={() => setShowEditProfile(true)}
          className="absolute top-4 right-4 p-2 rounded-full bg-secondary/80 hover:bg-secondary text-primary active:scale-95 transition"
          aria-label="Edit profile"
        >
          <Pencil className="w-4 h-4" />
        </button>
        {user?.avatar_url ? (
          <Image src={user.avatar_url} alt="Avatar" className="w-20 h-20 rounded-full overflow-hidden mx-auto shadow-lg shadow-primary/30" fittingType="fill" />
        ) : (
          <div className="grid place-items-center w-20 h-20 rounded-full bg-gradient-to-br from-primary to-[hsl(320,40%,45%)] text-white text-3xl font-display font-bold mx-auto shadow-lg shadow-primary/30">
            {(user?.username || user?.full_name || 'S').charAt(0).toUpperCase()}
          </div>
        )}
        <h1 className="font-display text-xl font-semibold mt-3">{user?.username || user?.full_name || 'Student'}</h1>
        <p className="text-xs text-muted-foreground">{user?.email || ''}</p>
        <span className="pill bg-accent/15 text-accent-foreground dark:text-accent mt-2">Piano Student</span>
      </div>

      {/* Practice profile */}
      <PracticeProfileCard user={user} onUpdated={setUser} />

      {/* Account settings */}
      <section className="space-y-2">
        <h2 className="font-display text-lg font-semibold">Account</h2>
        <button onClick={() => setShowAccountSettings(true)} className="card w-full p-4 flex items-center gap-3 text-left">
          <span className="grid place-items-center w-10 h-10 rounded-xl bg-secondary text-primary">
            <Settings className="w-5 h-5" />
          </span>
          <div className="flex-1">
            <p className="font-semibold text-sm">Account settings</p>
            <p className="text-xs text-muted-foreground">Email and password</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </button>
      </section>

      {/* Log out & Delete account — standalone actions */}
      <section className="space-y-2">
        <button onClick={handleLogout} className="card w-full p-4 flex items-center gap-3 text-left">
          <span className="grid place-items-center w-10 h-10 rounded-xl bg-secondary text-primary">
            <LogOut className="w-5 h-5" />
          </span>
          <div className="flex-1">
            <p className="font-semibold text-sm">Log out</p>
            <p className="text-xs text-muted-foreground">Sign out of your account on this device</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </button>
        <button onClick={handleDelete} disabled={deleting} className="card w-full p-4 flex items-center gap-3 text-left">
          <span className="grid place-items-center w-10 h-10 rounded-xl bg-destructive/10 text-destructive">
            <Trash2 className="w-5 h-5" />
          </span>
          <div className="flex-1">
            <p className="font-semibold text-sm text-destructive">Delete account</p>
            <p className="text-xs text-muted-foreground">{deleting ? 'Deleting…' : 'Permanently remove your account and data'}</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </button>
      </section>

      {showEditProfile && (
        <EditProfileModal user={user} onClose={() => setShowEditProfile(false)} onSaved={async (u) => { setUser(u); setShowEditProfile(false); await refreshUser(); }} />
      )}
      {showAccountSettings && (
        <AccountSettingsModal user={user} onClose={() => setShowAccountSettings(false)} />
      )}
    </div>
  );
}