import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Plus, X, Music2, Loader2 } from 'lucide-react';
import { todayDateStr } from '@/lib/practiceUtils';
import { createEventForPiece } from '@/lib/pieceEvent';

const GOAL_OPTIONS = ['Personal Learning', 'Competition', 'Recital', 'Piano Exam', 'Performance'];

const EMPTY_SECTION = { name: '', focus: '', difficulty: 2 };

export default function FirstPieceSetup({ onClose, onSaved }) {
  const [piece, setPiece] = useState({
    title: '',
    composer: '',
    key_signature: '',
    difficulty: 3,
    goal: 'Personal Learning',
    performance_date: '',
    event_name: '',
    teacher_notes: '',
  });
  const [sections, setSections] = useState([{ ...EMPTY_SECTION }, { ...EMPTY_SECTION }]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const updatePiece = (field, value) => setPiece((p) => ({ ...p, [field]: value }));
  const updateSection = (idx, field, value) => {
    setSections((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s)));
  };
  const addSection = () => setSections((prev) => [...prev, { ...EMPTY_SECTION }]);
  const removeSection = (idx) => setSections((prev) => prev.filter((_, i) => i !== idx));

  const save = async () => {
    setError('');
    if (!piece.title.trim()) {
      setError('Please enter a piece title');
      return;
    }
    const validSections = sections.filter((s) => s.name.trim());
    if (validSections.length === 0) {
      setError('Add at least one section (e.g., "Measures 1–6")');
      return;
    }
    setSaving(true);
    try {
      const created = await base44.entities.Piece.create({
        title: piece.title.trim(),
        composer: piece.composer?.trim() || null,
        key_signature: piece.key_signature?.trim() || null,
        difficulty: Number(piece.difficulty),
        status: 'learning',
        priority: 'medium',
        goal: piece.goal,
        performance_date: null,
        teacher_notes: piece.teacher_notes?.trim() || null,
        started_date: todayDateStr(),
      });
      for (const s of validSections) {
        await base44.entities.Section.create({
          name: s.name.trim(),
          focus: s.focus?.trim() || null,
          difficulty: Number(s.difficulty),
          piece_id: created.id,
          piece_title: created.title,
          status: 'new',
          priority: 'medium',
          times_practiced: 0,
        });
      }
      await createEventForPiece(created, { name: piece.event_name, date: piece.performance_date });
      onSaved();
    } catch (err) {
      setError(err.message || 'Could not save your piece');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div className="w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto animate-in" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 pt-4 pb-3 bg-card border-b border-border/60">
          <div className="flex items-center gap-2">
            <span className="grid place-items-center w-9 h-9 rounded-xl bg-primary/10 text-primary">
              <Music2 className="w-4 h-4" />
            </span>
            <h3 className="font-display text-lg font-semibold">Add Your First Piece</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-secondary">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Piece Details</p>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Piece title (required)"
                value={piece.title}
                onChange={(e) => updatePiece('title', e.target.value)}
                className="w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Composer"
                  value={piece.composer}
                  onChange={(e) => updatePiece('composer', e.target.value)}
                  className="rounded-2xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <input
                  type="text"
                  placeholder="Key"
                  value={piece.key_signature}
                  onChange={(e) => updatePiece('key_signature', e.target.value)}
                  className="rounded-2xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">Difficulty</label>
                  <select
                    value={piece.difficulty}
                    onChange={(e) => updatePiece('difficulty', e.target.value)}
                    className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>{n} / 5</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">Goal</label>
                  <select
                    value={piece.goal}
                    onChange={(e) => updatePiece('goal', e.target.value)}
                    className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm"
                  >
                    {GOAL_OPTIONS.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
              </div>
              {piece.goal !== 'Personal Learning' && (
                <div className="space-y-3">
                  <div>
                    <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">{piece.goal === 'Recital' ? 'Recital Date' : piece.goal === 'Competition' ? 'Competition Date' : 'Event date'}</label>
                    <input
                      type="date"
                      value={piece.performance_date}
                      onChange={(e) => updatePiece('performance_date', e.target.value)}
                      className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">{piece.goal === 'Recital' ? 'Recital Name' : piece.goal === 'Competition' ? 'Competition Name' : 'Event name'}</label>
                    <input
                      type="text"
                      value={piece.event_name}
                      onChange={(e) => updatePiece('event_name', e.target.value)}
                      placeholder={piece.goal === 'Recital' ? 'Winter Piano Recital' : piece.goal === 'Competition' ? 'Seattle Young Musicians Competition' : 'Spring Recital'}
                      className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                </div>
              )}
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">Teacher Notes (optional)</label>
                <textarea
                  placeholder="Focus on dynamics in the recap…"
                  value={piece.teacher_notes}
                  onChange={(e) => updatePiece('teacher_notes', e.target.value)}
                  rows={2}
                  className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Sections</p>
            <p className="text-[11px] text-muted-foreground mb-2">
              Break your piece into practice sections (e.g., "Measures 1–6", "B section", "Coda").
            </p>
            <div className="space-y-3">
              {sections.map((s, idx) => (
                <div key={idx} className="rounded-2xl border border-border/60 bg-secondary/30 p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder={`Section ${idx + 1} name (required)`}
                      value={s.name}
                      onChange={(e) => updateSection(idx, 'name', e.target.value)}
                      className="flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    {sections.length > 1 && (
                      <button
                        onClick={() => removeSection(idx)}
                        className="p-1.5 text-muted-foreground hover:text-destructive rounded-full hover:bg-destructive/10 flex-shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    placeholder="Focus (optional)"
                    value={s.focus}
                    onChange={(e) => updateSection(idx, 'focus', e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                  <div>
                    <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">Difficulty</label>
                    <select
                      value={s.difficulty}
                      onChange={(e) => updateSection(idx, 'difficulty', e.target.value)}
                      className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>{n} / 5</option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={addSection} className="btn-ghost w-full text-sm mt-3">
              <Plus className="w-4 h-4" /> Add section
            </button>
          </div>

          {error && <div className="p-3 rounded-2xl bg-destructive/10 text-destructive text-sm">{error}</div>}

          <button onClick={save} disabled={saving} className="btn-primary w-full h-12">
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Saving…
              </>
            ) : (
              'Save & Generate Plan'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}