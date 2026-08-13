import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Modal, Label, Input, Textarea } from './FormPrimitives';
import { BottomSheetSelect } from '@/components/ui/bottom-sheet-select';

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
          <BottomSheetSelect
            value={form.difficulty}
            onChange={(v) => setForm({ ...form, difficulty: v })}
            options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: `${n} / 5` }))}
            label="Difficulty"
          />
        </div>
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
      <Textarea label="Teacher notes" value={form.teacher_notes} onChange={(v) => setForm({ ...form, teacher_notes: v })} placeholder="Hands separately first…" />
      <button onClick={save} disabled={saving} className="btn-primary w-full">
        {saving ? 'Saving…' : 'Save changes'}
      </button>
    </Modal>
  );
}