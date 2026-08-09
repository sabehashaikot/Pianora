import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Image } from '@/components/ui/image';
import { Camera, Loader2, X } from 'lucide-react';

export default function EditProfileModal({ user, onClose, onSaved }) {
  const [username, setUsername] = useState(user?.username || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setAvatarUrl(file_url);
    } catch {
      setError('Could not upload image. Please try again.');
    }
    setUploading(false);
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      await base44.auth.updateMe({
        username: username.trim(),
        avatar_url: avatarUrl || null,
      });
      const freshUser = await base44.auth.me().catch(() => null);
      onSaved(freshUser || { ...user, username: username.trim(), avatar_url: avatarUrl });
    } catch (err) {
      setError(err?.message || 'Could not save. Please try again.');
    }
    setSaving(false);
  };

  const initial = (username || user?.full_name || 'S').charAt(0).toUpperCase();

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full sm:max-w-md bg-card rounded-t-3xl sm:rounded-3xl p-6 space-y-5 max-h-[90vh] overflow-y-auto animate-in" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Edit profile</h2>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-secondary transition">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        {error && <div className="p-2.5 rounded-2xl bg-destructive/10 text-destructive text-xs">{error}</div>}

        <div className="flex flex-col items-center gap-3">
          <div className="relative">
            {avatarUrl ? (
              <Image src={avatarUrl} alt="Avatar" className="w-24 h-24 rounded-full overflow-hidden shadow-lg shadow-primary/30" fittingType="fill" />
            ) : (
              <div className="grid place-items-center w-24 h-24 rounded-full bg-gradient-to-br from-primary to-[hsl(320,40%,45%)] text-white text-3xl font-display font-bold shadow-lg shadow-primary/30">
                {initial}
              </div>
            )}
            <label className="absolute bottom-0 right-0 grid place-items-center w-8 h-8 rounded-full bg-primary text-white shadow-md cursor-pointer active:scale-95 transition">
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
              <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
            </label>
          </div>
          {avatarUrl && (
            <button onClick={() => setAvatarUrl('')} className="text-xs text-muted-foreground hover:text-destructive transition">
              Remove photo
            </button>
          )}
        </div>

        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Display name</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Your name"
            className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <button onClick={handleSave} disabled={saving || uploading} className="btn-primary w-full">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  );
}