import { Mic, Cloud, Sparkles, X } from 'lucide-react';

const STORAGE_KEY = 'pianora_mic_disclosure_accepted';

export function hasMicDisclosureBeenAccepted() {
  try { return localStorage.getItem(STORAGE_KEY) === 'true'; } catch { return false; }
}

/**
 * Prominent in-app disclosure shown before the microphone permission is
 * requested for the first time. Google Play requires this disclosure to
 * appear in the app, before the permission request, for sensitive data
 * access (microphone/audio recording).
 */
export default function MicDisclosureDialog({ onAccept, onCancel }) {
  const accept = () => {
    try { localStorage.setItem(STORAGE_KEY, 'true'); } catch {}
    onAccept();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full sm:max-w-md bg-card rounded-t-3xl sm:rounded-3xl p-6 space-y-5 max-h-[90vh] overflow-y-auto animate-in">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid place-items-center w-9 h-9 rounded-xl bg-primary/10 text-primary">
              <Mic className="w-5 h-5" />
            </span>
            <h2 className="font-display text-lg font-semibold">Microphone Access</h2>
          </div>
          <button onClick={onCancel} className="p-1.5 rounded-full hover:bg-secondary transition">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        <p className="text-sm text-foreground/90 leading-relaxed">
          Pianora needs microphone access to record your piano playing for the Record &amp; Feedback feature.
          Here's what happens when you record:
        </p>

        <div className="space-y-3">
          <DisclosureRow icon={Mic} title="What we access">
            Your device microphone — only while you are actively recording, and only when you tap the record button.
          </DisclosureRow>
          <DisclosureRow icon={Cloud} title="Where your audio goes">
            The recording is uploaded to Pianora's cloud storage on our backend platform (Base44).
          </DisclosureRow>
          <DisclosureRow icon={Sparkles} title="How it's used">
            The audio and your piece details are sent to an AI language model that analyzes your playing and generates
            feedback scores and coaching notes. The results are saved to your practice history.
          </DisclosureRow>
        </div>

        <div className="rounded-2xl bg-secondary/60 p-3">
          <p className="text-xs text-muted-foreground leading-relaxed">
            We do not listen to or record audio at any other time. Your recordings are private to your account and
            protected by row-level security. You can delete any recording or your entire account at any time.
          </p>
        </div>

        <div className="flex gap-3">
          <button onClick={onCancel} className="btn-ghost flex-1">Cancel</button>
          <button onClick={accept} className="btn-primary flex-1">Continue</button>
        </div>
      </div>
    </div>
  );
}

function DisclosureRow({ icon: Icon, title, children }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid place-items-center w-8 h-8 rounded-lg bg-primary/10 text-primary flex-shrink-0">
        <Icon className="w-4 h-4" />
      </span>
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">{children}</p>
      </div>
    </div>
  );
}