import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Modal, Label, Input } from './FormPrimitives';
import { BottomSheetSelect } from '@/components/ui/bottom-sheet-select';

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
        <BottomSheetSelect
          value={form.piece_id}
          onChange={(v) => setForm({ ...form, piece_id: v })}
          options={[{ value: '', label: '— Technique / other —' }, ...pieces.map((p) => ({ value: p.id, label: p.title }))]}
          label="Piece"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Minutes" value={form.estimated_minutes} onChange={(v) => setForm({ ...form, estimated_minutes: v })} placeholder="15" />
        <div>
          <Label>Priority</Label>
          <BottomSheetSelect
            value={form.priority}
            onChange={(v) => setForm({ ...form, priority: v })}
            options={[
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
            ]}
            label="Priority"
          />
        </div>
      </div>
      <button onClick={save} disabled={saving} className="btn-primary w-full">
        {saving ? 'Saving…' : 'Save changes'}
      </button>
    </Modal>
  );
}