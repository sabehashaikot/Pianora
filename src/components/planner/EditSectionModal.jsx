import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Modal, Label, Input, Textarea } from './FormPrimitives';

export default function EditSectionModal({ section, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: section.name || '',
    focus: section.focus || '',
    difficulty: section.difficulty || 2,
    priority: section.priority || 'medium',
    teacher_notes: section.teacher_notes || '',
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    await base44.entities.Section.update(section.id, { ...form, difficulty: Number(form.difficulty) });
    setSaving(false);
    onSaved();
  };

  return (
    <Modal title={`Edit · ${section.name}`} onClose={onClose}>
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
        {saving ? 'Saving…' : 'Save changes'}
      </button>
    </Modal>
  );
}