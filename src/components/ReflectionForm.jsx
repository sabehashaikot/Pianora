import { useState } from 'react';
import { Sparkles, Check } from 'lucide-react';

const DIFFICULTY_OPTIONS = [
  { value: 'easy', emoji: '😊', label: 'Easy' },
  { value: 'comfortable', emoji: '😐', label: 'Comfortable' },
  { value: 'needs_work', emoji: '😓', label: 'Needs work' },
];

export default function ReflectionForm({ pieceTitle, defaultMinutes = 0, onSubmit, onCancel }) {
  const [difficulty, setDifficulty] = useState('');
  const [difficult, setDifficult] = useState('');
  const [improved, setImproved] = useState('');
  const [focusNext, setFocusNext] = useState('');
  const [minutes, setMinutes] = useState(defaultMinutes || '');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!difficulty && !difficult.trim() && !improved.trim() && !focusNext.trim()) return;
    setSaving(true);
    try {
      await onSubmit({
        difficulty: difficulty || undefined,
        difficult_part: difficult.trim(),
        improved_part: improved.trim(),
        focus_next: focusNext.trim(),
        session_minutes: minutes ? parseInt(minutes, 10) : defaultMinutes || 0,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card p-5 space-y-4 animate-in">
      <div className="flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-accent" />
        <h3 className="font-display text-lg font-semibold">Reflection</h3>
      </div>
      {pieceTitle && <p className="text-sm text-muted-foreground -mt-2">How did practicing {pieceTitle} go?</p>}

      <div>
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">How did this practice feel?</label>
        <div className="mt-1.5 grid grid-cols-3 gap-2">
          {DIFFICULTY_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setDifficulty(opt.value)}
              className={`rounded-2xl border px-2 py-3 text-xs font-semibold transition ${
                difficulty === opt.value ? 'border-primary bg-primary/10 text-primary' : 'border-input bg-background text-muted-foreground'
              }`}
            >
              <span className="block text-lg leading-none mb-1">{opt.emoji}</span>
              {opt.label}
            </button>
          ))}
        </div>
        {difficulty === 'needs_work' && (
          <p className="text-[11px] text-muted-foreground mt-1.5">Cadence will keep this section in your plan for another focused session.</p>
        )}
        {difficulty === 'easy' && (
          <p className="text-[11px] text-muted-foreground mt-1.5">Cadence will move you ahead to the next challenge.</p>
        )}
      </div>

      <Field label="What felt difficult today?" value={difficult} onChange={setDifficult} placeholder="The left-hand arpeggios in measures 12–16…" />
      <Field label="What improved?" value={improved} onChange={setImproved} placeholder="My tempo was steadier than last time…" />
      <Field label="What should I focus on next time?" value={focusNext} onChange={setFocusNext} placeholder="Slow practice with metronome at 60 bpm…" />

      <div>
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Practice minutes</label>
        <input
          type="number"
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          placeholder={defaultMinutes ? String(defaultMinutes) : '0'}
          className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      <div className="flex gap-2 pt-1">
        {onCancel && (
          <button onClick={onCancel} className="btn-ghost flex-1">
            Skip
          </button>
        )}
        <button onClick={submit} disabled={saving} className="btn-primary flex-1">
          <Check className="w-4 h-4" /> {saving ? 'Saving…' : 'Save reflection'}
        </button>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder }) {
  return (
    <div>
      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={2}
        className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
      />
    </div>
  );
}