import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import {
  Plus, Music2, ChevronDown, ChevronRight, Trash2, Lightbulb, X, Clock, Pencil,
} from 'lucide-react';
import {
  todayDateStr, statusStyle, statusLabels, formatMinutes,
} from '@/lib/practiceUtils';

export default function Planner() {
  const [loading, setLoading] = useState(true);
  const [pieces, setPieces] = useState([]);
  const [sections, setSections] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [showAddPiece, setShowAddPiece] = useState(false);
  const [addingSectionFor, setAddingSectionFor] = useState(null);

  const load = async () => {
    const [p, s] = await Promise.all([
      base44.entities.Piece.list('-created_date', 100),
      base44.entities.Section.list('-created_date', 200),
    ]);
    setPieces(p || []);
    setSections(s || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const sectionsFor = (pieceId) => sections.filter((s) => s.piece_id === pieceId);

  const recommendations = buildRecommendations(pieces, sections);

  return (
    <div className="space-y-5 pt-2 animate-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold">Practice Planner</h1>
          <p className="text-sm text-muted-foreground">Pieces, sections & smart suggestions</p>
        </div>
        <button onClick={() => setShowAddPiece(true)} className="btn-primary px-4 py-2.5">
          <Plus className="w-4 h-4" /> Piece
        </button>
      </div>

      {/* Adaptive recommendations */}
      {recommendations.length > 0 && (
        <section className="card p-4 bg-gradient-to-br from-primary/5 to-transparent">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="w-4 h-4 text-accent" />
            <h2 className="font-semibold text-sm">Smart suggestions</h2>
          </div>
          <div className="space-y-2">
            {recommendations.map((r, i) => (
              <div key={i} className="flex items-start gap-2.5 text-sm">
                <span className="grid place-items-center w-5 h-5 rounded-full bg-accent/20 text-accent text-[10px] font-bold mt-0.5 flex-shrink-0">{i + 1}</span>
                <p className="text-foreground/80 leading-snug">{r}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Pieces */}
      <section className="space-y-3">
        {loading && <div className="text-center py-10 text-muted-foreground text-sm">Loading…</div>}
        {pieces.map((p) => {
          const secs = sectionsFor(p.id);
          const isOpen = expanded === p.id;
          return (
            <div key={p.id} className="card overflow-hidden">
              <button
                onClick={() => setExpanded(isOpen ? null : p.id)}
                className="w-full flex items-center gap-3 p-4 text-left active:bg-secondary/50 transition"
              >
                <span className="grid place-items-center w-11 h-11 rounded-xl bg-secondary text-primary">
                  <Music2 className="w-5 h-5" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{p.title}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {p.composer || '—'}{p.key_signature ? ` · ${p.key_signature}` : ''} · {secs.length} section{secs.length !== 1 ? 's' : ''}
                  </p>
                </div>
                <span className={`pill ${statusStyle[p.status]}`}>{statusLabels[p.status]}</span>
                {isOpen ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
              </button>
              {isOpen && (
                <div className="px-4 pb-4 space-y-2.5">
                  {p.teacher_notes && (
                    <div className="rounded-2xl bg-secondary/60 p-3 text-xs text-secondary-foreground">
                      <p className="font-semibold mb-0.5">Teacher notes</p>
                      {p.teacher_notes}
                    </div>
                  )}
                  {secs.map((s) => (
                    <div key={s.id} className="flex items-center gap-2 rounded-2xl border border-border/60 p-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{s.name}</p>
                        {s.focus && <p className="text-xs text-muted-foreground truncate">Focus: {s.focus}</p>}
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`pill ${statusStyle[s.status]}`}>{statusLabels[s.status]}</span>
                          <span className="text-[11px] text-muted-foreground">{s.times_practiced || 0}× practiced</span>
                        </div>
                      </div>
                      <button onClick={() => deleteSection(s.id, load)} className="p-1.5 text-muted-foreground hover:text-destructive">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {secs.length === 0 && <p className="text-xs text-muted-foreground py-1">No sections yet. Break this piece down to practice strategically.</p>}
                  <button onClick={() => setAddingSectionFor(p)} className="btn-ghost w-full text-sm">
                    <Plus className="w-4 h-4" /> Add section
                  </button>
                </div>
              )}
            </div>
          );
        })}
        {!loading && pieces.length === 0 && (
          <div className="card p-10 text-center">
            <Music2 className="w-10 h-10 mx-auto text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground mt-3">No pieces yet. Add one to start planning.</p>
          </div>
        )}
      </section>

      {showAddPiece && <AddPieceModal onClose={() => setShowAddPiece(false)} onSaved={() => { setShowAddPiece(false); load(); }} />}
      {addingSectionFor && (
        <AddSectionModal piece={addingSectionFor} onClose={() => setAddingSectionFor(null)} onSaved={() => { setAddingSectionFor(null); load(); }} />
      )}
    </div>
  );
}

function buildRecommendations(pieces, sections) {
  const recs = [];
  const struggling = sections.filter((s) => s.status === 'learning' || (s.times_practiced > 5 && s.status !== 'mastered'));
  if (struggling.length) {
    recs.push(`Schedule “${struggling[0].name}” in short 5-minute blocks — it's still settling. Slow, focused reps beat full run-throughs.`);
  }
  const confident = sections.filter((s) => s.status === 'confident' || s.status === 'mastered');
  if (confident.length) {
    recs.push(`“${confident[0].name}” is sounding solid. Reduce its frequency and spend that time on newer challenges.`);
  }
  const recitalPieces = pieces.filter((p) => p.status === 'performance_ready');
  if (recitalPieces.length) {
    recs.push(`“${recitalPieces[0].title}” is recital-ready — add a full performance recording this week to build confidence under pressure.`);
  }
  if (pieces.length >= 2) {
    recs.push('Balance your session: ~60% on challenging sections, ~25% technique, ~15% run-throughs for flow.');
  }
  return recs.slice(0, 3);
}

function deleteSection(id, reload) {
  if (!confirm('Delete this section?')) return;
  base44.entities.Section.delete(id).then(reload);
}

function AddPieceModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ title: '', composer: '', key_signature: '', difficulty: 2, status: 'learning', teacher_notes: '' });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    await base44.entities.Piece.create({ ...form, difficulty: Number(form.difficulty), started_date: todayDateStr() });
    setSaving(false);
    onSaved();
  };

  return (
    <Modal title="Add piece" onClose={onClose}>
      <Input label="Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} placeholder="Moonlight Sonata, Op. 27" />
      <Input label="Composer" value={form.composer} onChange={(v) => setForm({ ...form, composer: v })} placeholder="Beethoven" />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Key" value={form.key_signature} onChange={(v) => setForm({ ...form, key_signature: v })} placeholder="C# minor" />
        <div>
          <Label>Difficulty</Label>
          <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm">
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} / 5</option>)}
          </select>
        </div>
      </div>
      <div>
        <Label>Status</Label>
        <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm">
          <option value="learning">Learning</option>
          <option value="in_progress">In Progress</option>
          <option value="polished">Polished</option>
          <option value="performance_ready">Recital Ready</option>
        </select>
      </div>
      <Textarea label="Teacher notes" value={form.teacher_notes} onChange={(v) => setForm({ ...form, teacher_notes: v })} placeholder="Focus on dynamics in the recap…" />
      <button onClick={save} disabled={saving} className="btn-primary w-full">
        <Plus className="w-4 h-4" /> {saving ? 'Saving…' : 'Add piece'}
      </button>
    </Modal>
  );
}

function AddSectionModal({ piece, onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', focus: '', difficulty: 2, priority: 'medium', teacher_notes: '' });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    await base44.entities.Section.create({
      ...form,
      difficulty: Number(form.difficulty),
      piece_id: piece.id,
      piece_title: piece.title,
      status: 'new',
      times_practiced: 0,
    });
    setSaving(false);
    onSaved();
  };

  return (
    <Modal title={`Add section · ${piece.title}`} onClose={onClose}>
      <Input label="Section name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="Measures 20–35" />
      <Input label="Focus" value={form.focus} onChange={(v) => setForm({ ...form, focus: v })} placeholder="Left-hand balance" />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Difficulty</Label>
          <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm">
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} / 5</option>)}
          </select>
        </div>
        <div>
          <Label>Priority</Label>
          <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
      </div>
      <Textarea label="Teacher notes" value={form.teacher_notes} onChange={(v) => setForm({ ...form, teacher_notes: v })} placeholder="Hands separately first…" />
      <button onClick={save} disabled={saving} className="btn-primary w-full">
        <Plus className="w-4 h-4" /> {saving ? 'Saving…' : 'Add section'}
      </button>
    </Modal>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div className="w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl p-5 space-y-3 max-h-[90vh] overflow-y-auto animate-in" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between sticky -top-5 -mx-5 px-5 pt-2 pb-2 bg-card">
          <h3 className="font-display text-lg font-semibold">{title}</h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-secondary"><X className="w-5 h-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Label({ children }) {
  return <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{children}</label>;
}
function Input({ label, value, onChange, placeholder }) {
  return (
    <div>
      <Label>{label}</Label>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
    </div>
  );
}
function Textarea({ label, value, onChange, placeholder }) {
  return (
    <div>
      <Label>{label}</Label>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={2} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring" />
    </div>
  );
}