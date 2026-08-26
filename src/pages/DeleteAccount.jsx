import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Download, Trash2, Shield, Loader2, Check, AlertTriangle, ChevronLeft } from 'lucide-react';
import Logo from '@/components/Logo';
import { downloadUserData } from '@/lib/exportUserData';

export default function DeleteAccount() {
  const [authed, setAuthed] = useState(null); // null = checking, true/false
  const [downloading, setDownloading] = useState(false);
  const [downloadDone, setDownloadDone] = useState(false);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteResult, setDeleteResult] = useState(null);

  useEffect(() => {
    base44.auth.isAuthenticated().then(setAuthed);
  }, []);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadUserData();
      setDownloadDone(true);
    } catch (e) {
      alert('Could not download your data. Please try again.');
    }
    setDownloading(false);
  };

  const handleDelete = async () => {
    if (!confirmChecked) return;
    setDeleting(true);
    try {
      const res = await base44.functions.invoke('deleteMyAccount', {});
      setDeleteResult(res?.data || res);
      // Clear local session
      try {
        localStorage.removeItem('base44_access_token');
        localStorage.removeItem('token');
      } catch {}
    } catch (e) {
      const msg = e?.data?.error || e?.message || 'Could not delete your account. Please try again.';
      alert(msg);
    }
    setDeleting(false);
  };

  return (
    <div className="min-h-screen bg-background" style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="mx-auto max-w-md px-5 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <Logo size="md" />
          <h1 className="font-display text-2xl font-semibold">Account & Data Deletion</h1>
          <p className="text-sm text-muted-foreground">Download your data or permanently delete your Pianora account.</p>
        </div>

        {authed === null && (
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {authed === false && (
          <div className="card p-6 space-y-4 text-center">
            <Shield className="w-10 h-10 mx-auto text-primary" />
            <p className="text-sm text-muted-foreground">
              To download your data or delete your account, please log in first.
            </p>
            <Link to="/login?returnTo=/delete-account" className="btn-primary w-full">
              Log in
            </Link>
          </div>
        )}

        {authed === true && !deleteResult && (
          <>
            {/* Download My Data */}
            <section className="card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <span className="grid place-items-center w-9 h-9 rounded-xl bg-primary/10 text-primary">
                  <Download className="w-5 h-5" />
                </span>
                <h2 className="font-display text-lg font-semibold">Download My Data</h2>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Before deleting your account, you can download all your Pianora data as a JSON file. This includes your
                profile, pieces, sections, practice tasks, reflections, recordings (with scores and feedback), goals,
                volunteer logs, and community events.
              </p>
              <button onClick={handleDownload} disabled={downloading} className="btn-ghost w-full">
                {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                {downloading ? 'Preparing download…' : 'Download my data'}
              </button>
              {downloadDone && (
                <p className="flex items-center gap-1.5 text-sm text-emerald-600">
                  <Check className="w-4 h-4" /> Download started — check your downloads folder.
                </p>
              )}
            </section>

            {/* Delete My Account */}
            <section className="card p-5 space-y-3 border-destructive/30">
              <div className="flex items-center gap-2">
                <span className="grid place-items-center w-9 h-9 rounded-xl bg-destructive/10 text-destructive">
                  <Trash2 className="w-5 h-5" />
                </span>
                <h2 className="font-display text-lg font-semibold text-destructive">Delete My Account</h2>
              </div>

              <div className="rounded-2xl bg-destructive/5 border border-destructive/20 p-4 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                  <p className="text-sm font-semibold text-destructive">This action is permanent and cannot be undone.</p>
                </div>
                <ul className="text-sm text-foreground/80 space-y-1 pl-6 list-disc">
                  <li>All your pieces, sections, practice tasks, and reflections will be permanently deleted.</li>
                  <li>All your recordings, audio files, scores, and AI feedback will be permanently deleted.</li>
                  <li>All your goals, events, volunteer logs, and community events will be permanently deleted.</li>
                  <li>Your profile information (name, grade, skill level, photo, etc.) will be cleared.</li>
                </ul>
              </div>

              <div className="rounded-2xl bg-secondary/60 border border-border p-4 space-y-2.5">
                <p className="text-sm font-semibold">Data retention after deletion</p>
                <ul className="text-sm text-foreground/80 space-y-1.5">
                  <li><strong>Practice data (pieces, recordings, tasks, reflections, goals, etc.):</strong> Moved to a
                    recoverable &ldquo;Recently Deleted&rdquo; state for <strong>30 days</strong>, then permanently
                    deleted and cannot be restored.</li>
                  <li><strong>Backups:</strong> Pianora does not maintain separate backups of your data. The 30-day
                    recovery window described above is the only period during which deleted data still exists.</li>
                  <li><strong>Profile photo &amp; uploaded audio:</strong> Deleted along with your data — retained for
                    the same 30-day recovery window, then permanently removed.</li>
                  <li><strong>Login credentials (email &amp; password):</strong> Pianora attempts to remove your login
                    identity at the same time as your data. If the backend platform does not complete this removal,
                    your email and a hashed (encrypted) version of your password may remain in the authentication
                    system. These credentials cannot be used to log in or access any data, and there is no automatic
                    deletion period for them. To ensure full removal, contact us using the contact information in our
                    Privacy Policy and we will manually remove your login identity.</li>
                  <li><strong>Legal retention:</strong> The platform may retain limited data if required by law or for
                    legal claims, only for as long as necessary.</li>
                </ul>
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmChecked}
                  onChange={(e) => setConfirmChecked(e.target.checked)}
                  className="mt-0.5 w-5 h-5 rounded border-border text-destructive focus:ring-destructive"
                />
                <span className="text-sm text-foreground/90">
                  I understand that deleting my account is permanent, all my data will be erased, and this cannot be undone.
                </span>
              </label>

              <button
                onClick={handleDelete}
                disabled={!confirmChecked || deleting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-destructive px-5 py-3 text-sm font-semibold text-destructive-foreground shadow-lg active:scale-95 transition disabled:opacity-50"
              >
                {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                {deleting ? 'Deleting account…' : 'Delete my account permanently'}
              </button>
            </section>
          </>
        )}

        {deleteResult && (
          <div className="card p-6 space-y-4 text-center animate-in">
            <div className="grid place-items-center w-14 h-14 rounded-full bg-emerald-100 mx-auto">
              <Check className="w-7 h-7 text-emerald-600" />
            </div>
            <h2 className="font-display text-xl font-semibold">Account deleted</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Your Pianora data and profile have been deleted. Your data will be permanently removed from the
              platform&rsquo;s 30-day recovery window and cannot be restored after that period.
            </p>
            {deleteResult.warning && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 dark:bg-amber-900/20 dark:border-amber-800">
                <p className="text-xs text-foreground/80">{deleteResult.warning}</p>
              </div>
            )}
            <Link to="/login" className="btn-primary w-full">Return to login</Link>
          </div>
        )}

        <div className="text-center pt-2">
          <Link to="/privacy-policy" className="text-sm text-muted-foreground hover:text-primary underline">
            Privacy Policy
          </Link>
        </div>
      </div>
    </div>
  );
}