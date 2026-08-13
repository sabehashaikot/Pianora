import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Modal, Label, Input, Textarea } from './FormPrimitives';
import { syncEventForPiece } from '@/lib/pieceEvent';

export default function EditPieceModal({ piece, goals, onClose, onSaved }) {
  const linkedGoal = (goals || []).find(
    (g) => g.piece_id === piece.id || (Array.isArray(g.piece_ids) && g.piece_ids.includes(piece.id)),
  );
  const [form, setForm] = useState({
    title: piece.title || '',
    composer: piece.composer || '',
    key_signature: piece.key_signature || '',
    difficulty: piece.difficulty || 2,
    status: piece.status || 'learning',
    goal: piece.goal || 'Personal Learning',
    performance_date: piece.performance_date || '',
    event_name: linkedGoal?.title || '',
    event_date: linkedGoal?.target_date || '',
    teacher_notes: piece.teacher_notes || '',
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    const { event_name, event_date, ...pieceFields } = form;
    const isEventGoal = form.goal === 'Recital' || form.goal === 'Competition';
    const wasEventGoal = piece.goal === 'Recital' || piece.goal === 'Competition';
    const pieceUpdate = { ...pieceFields, difficulty: Number(form.difficulty) };
    // For Recital/Competition the date lives in the linked Goal event, not on the piece.
    if (isEventGoal) pieceUpdate.performance_date = null;
    await base44.entities.Piece.update(piece.id, pieceUpdate);
    // Sync the linked Goal event: create/update for Recital/Competition, remove when
    // the goal changes away from them. Other goals keep their existing behavior.
    if (isEventGoal || wasEventGoal) {
      await syncEventForPiece({ id: piece.id, goal: form.goal }, goals, { name: event_name, date: event_date });
    }
    setSaving(false);
    onSaved();
  };

  return (
    <Modal title="Edit piece" onClose={onClose}>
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
      <div>
        <Label>Goal</Label>
        <select value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value, performance_date: e.target.value === 'Personal Learning' ? '' : form.performance_date })} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm">
          <option value="Personal Learning">Personal Learning</option>
          <option value="Competition">Competition</option>
          <option value="Recital">Recital</option>
          <option value="Piano Exam">Piano Exam</option>
          <option value="Performance">Performance</option>
        </select>
      </div>
      {form.goal === 'Recital' || form.goal === 'Competition' ? (
        <div className="space-y-3">
          <Input
            label={form.goal === 'Recital' ? 'Recital Name' : 'Competition Name'}
            value={form.event_name}
            onChange={(v) => setForm({ ...form, event_name: v })}
            placeholder={form.goal === 'Recital' ? 'Winter Piano Recital' : 'Seattle Young Musicians Competition'}
          />
          <div>
            <Label>{form.goal === 'Recital' ? 'Recital Date' : 'Competition Date'}</Label>
            <input type="date" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
          </div>
        </div>
      ) : form.goal !== 'Personal Learning' && (
        <div>
          <Label>Performance Date (Optional)</Label>
          <input type="date" value={form.performance_date} onChange={(e) => setForm({ ...form, performance_date: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
        </div>
      )}
      <Textarea label="Teacher notes" value={form.teacher_notes} onChange={(v) => setForm({ ...form, teacher_notes: v })} placeholder="Focus on dynamics in the recap…" />
      <button onClick={save} disabled={saving} className="btn-primary w-full">
        {saving ? 'Saving…' : 'Save changes'}
      </button>
    </Modal>
  );
}