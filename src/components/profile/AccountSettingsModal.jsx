import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, KeyRound, X, ChevronRight, Moon, Sun, Shield, Trash2, Download } from 'lucide-react';
import { useTheme } from 'next-themes';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

export default function AccountSettingsModal({ user, onClose }) {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const { refreshUser } = useAuth();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isDark = mounted && theme === 'dark';

  const toggleTheme = async () => {
    const newTheme = isDark ? 'light' : 'dark';
    setTheme(newTheme);
    try {
      await base44.auth.updateMe({ theme: newTheme });
      refreshUser();
    } catch {}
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

        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 rounded-2xl border border-border/60 p-3.5 text-left active:scale-[0.98] transition"
        >
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-secondary text-primary">
            {isDark ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </span>
          <div className="flex-1">
            <p className="text-sm font-semibold">Dark mode</p>
            <p className="text-xs text-muted-foreground">{isDark ? 'On' : 'Off'}</p>
          </div>
          <span className={`relative w-11 h-6 rounded-full transition-colors ${isDark ? 'bg-primary' : 'bg-muted'}`}>
            <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${isDark ? 'left-[22px]' : 'left-0.5'}`} />
          </span>
        </button>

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

        <button onClick={() => { onClose(); navigate('/delete-account'); }} className="w-full flex items-center gap-3 rounded-2xl border border-border/60 p-3.5 text-left active:scale-[0.98] transition">
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-secondary text-primary">
            <Download className="w-4 h-4" />
          </span>
          <div className="flex-1">
            <p className="text-sm font-semibold">Download my data</p>
            <p className="text-xs text-muted-foreground">Export your Pianora data as a file</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </button>

        <button onClick={() => { onClose(); navigate('/privacy-policy'); }} className="w-full flex items-center gap-3 rounded-2xl border border-border/60 p-3.5 text-left active:scale-[0.98] transition">
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-secondary text-primary">
            <Shield className="w-4 h-4" />
          </span>
          <div className="flex-1">
            <p className="text-sm font-semibold">Privacy Policy</p>
            <p className="text-xs text-muted-foreground">How Pianora handles your data</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </button>

        <button onClick={() => { onClose(); navigate('/delete-account'); }} className="w-full flex items-center gap-3 rounded-2xl border border-destructive/30 p-3.5 text-left active:scale-[0.98] transition">
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-destructive/10 text-destructive">
            <Trash2 className="w-4 h-4" />
          </span>
          <div className="flex-1">
            <p className="text-sm font-semibold text-destructive">Delete account</p>
            <p className="text-xs text-muted-foreground">Permanently delete your account and data</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>
    </div>
  );
}