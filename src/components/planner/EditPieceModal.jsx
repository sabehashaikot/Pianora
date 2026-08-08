import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Modal, Label, Input, Textarea } from './FormPrimitives';

export default function EditPieceModal({ piece, onClose, onSaved }) {
  const [form, setForm] = useState({
    title: piece.title || '',
    composer: piece.composer || '',
    key_signature: piece.key_signature || '',
    difficulty: piece.difficulty || 2,
    status: piece.status || 'learning',
    goal: piece.goal || 'Personal Learning',
    performance_date: piece.performance_date || '',
    teacher_notes: piece.teacher_notes || '',
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    await base44.entities.Piece.update(piece.id, { ...form, difficulty: Number(form.difficulty) });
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
      {form.goal !== 'Personal Learning' && (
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