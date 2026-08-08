import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Modal, Label, Input } from './FormPrimitives';

export default function EditTaskModal({ task, pieces, onClose, onSaved }) {
  const [form, setForm] = useState({
    title: task.title || '',
    piece_id: task.piece_id || '',
    estimated_minutes: task.estimated_minutes || 10,
    priority: task.priority || 'medium',
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    const piece = pieces.find((p) => p.id === form.piece_id);
    await base44.entities.PracticeTask.update(task.id, {
      title: form.title.trim(),
      piece_id: form.piece_id || null,
      piece_title: piece?.title || null,
      estimated_minutes: Number(form.estimated_minutes) || 10,
      priority: form.priority,
    });
    setSaving(false);
    onSaved();
  };

  return (
    <Modal title="Edit task" onClose={onClose}>
      <Input label="Task" value={form.title} onChange={(v) => setForm({ ...form, title: v })} placeholder="Slow practice, measures 12–16" />
      <div>
        <Label>Piece (optional)</Label>
        <select value={form.piece_id} onChange={(e) => setForm({ ...form, piece_id: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm">
          <option value="">— Technique / other —</option>
          {pieces.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Minutes" value={form.estimated_minutes} onChange={(v) => setForm({ ...form, estimated_minutes: v })} placeholder="15" />
        <div>
          <Label>Priority</Label>
          <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
      </div>
      <button onClick={save} disabled={saving} className="btn-primary w-full">
        {saving ? 'Saving…' : 'Save changes'}
      </button>
    </Modal>
  );
}