import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Mail, KeyRound, Trash2, Loader2, X, ChevronRight } from 'lucide-react';

export default function AccountSettingsModal({ user, onClose, onDeleted }) {
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!confirm('Delete your account? This removes your profile and practice data. Your login credentials will remain — contact support to fully remove your account.')) return;
    setDeleting(true);
    try {
      const res = await base44.functions.invoke('deleteMyAccount', {});
      if (res?.data?.warning) {
        alert(res.data.warning);
      }
      onDeleted();
    } catch (e) {
      setDeleting(false);
      const msg = e?.data?.error || e?.message || 'Could not delete account. Please try again or contact support.';
      alert(msg);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full sm:max-w-md bg-card rounded-t-3xl sm:rounded-3xl p-6 space-y-4 max-h-[90vh] overflow-y-auto animate-in" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Account settings</h2>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-secondary transition">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-border/60 p-3.5">
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-secondary text-primary">
            <Mail className="w-4 h-4" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] text-muted-foreground">Email</p>
            <p className="text-sm font-semibold truncate">{user?.email || '—'}</p>
          </div>
        </div>

        <button onClick={() => { onClose(); navigate('/forgot-password'); }} className="w-full flex items-center gap-3 rounded-2xl border border-border/60 p-3.5 text-left active:scale-[0.98] transition">
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-secondary text-primary">
            <KeyRound className="w-4 h-4" />
          </span>
          <div className="flex-1">
            <p className="text-sm font-semibold">Reset password</p>
            <p className="text-xs text-muted-foreground">Send a password reset link to your email</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </button>

        <button onClick={handleDelete} disabled={deleting} className="w-full flex items-center gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 p-3.5 text-left active:scale-[0.98] transition">
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-destructive/10 text-destructive">
            {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          </span>
          <div className="flex-1">
            <p className="text-sm font-semibold text-destructive">Delete account</p>
            <p className="text-xs text-muted-foreground">{deleting ? 'Deleting…' : 'Permanently remove your account and data'}</p>
          </div>
        </button>
      </div>
    </div>
  );
}