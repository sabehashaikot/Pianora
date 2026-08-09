import { useNavigate } from 'react-router-dom';
import { Mail, KeyRound, X, ChevronRight } from 'lucide-react';

export default function AccountSettingsModal({ user, onClose }) {
  const navigate = useNavigate();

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
      </div>
    </div>
  );
}