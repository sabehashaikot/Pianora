import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Modal, Label, Input } from './FormPrimitives';
import PiecePicker from './PiecePicker';

const PIECE_GOAL_MAP = {
  Competition: 'competition',
  Recital: 'recital',
  'Piano Exam': 'exam',
  Performance: 'performance',
  'Personal Learning': 'milestone',
};

const TYPE_TO_PIECE_GOAL = {
  recital: 'Recital',
  competition: 'Competition',
  exam: 'Piano Exam',
  performance: 'Performance',
  audition: 'Personal Learning',
  milestone: 'Personal Learning',
};

export default function EditEventModal({ event, pieces, onClose, onSaved }) {
  const isPiece = event.sourceType === 'piece';
  const initialType = isPiece ? PIECE_GOAL_MAP[event.type] || 'milestone' : event.type || 'recital';
  const initialPieceIds = isPiece
    ? [event.sourceId]
    : (Array.isArray(event.piece_ids) && event.piece_ids.length
        ? event.piece_ids
        : (event.piece_id ? [event.piece_id] : []));

  const [form, setForm] = useState({
    title: event.title || '',
    type: initialType,
    date: event.date || '',
  });
  const [pieceIds, setPieceIds] = useState(initialPieceIds.length ? initialPieceIds : ['']);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!isPiece && !form.title.trim()) return;
    setSaving(true);
    if (isPiece) {
      await base44.entities.Piece.update(event.sourceId, {
        goal: TYPE_TO_PIECE_GOAL[form.type] || 'Personal Learning',
        performance_date: form.date,
      });
    } else {
      const ids = pieceIds.filter((id) => id);
      await base44.entities.Goal.update(event.sourceId, {
        title: form.title.trim(),
        type: form.type,
        target_date: form.date,
        piece_id: ids[0] || null,
        piece_ids: ids,
      });
    }
    setSaving(false);
    onSaved();
  };

  return (
    <Modal title="Edit event" onClose={onClose}>
      {isPiece ? (
        <div className="rounded-2xl bg-secondary/60 p-3 text-xs text-muted-foreground">
          <p className="font-semibold mb-0.5">Piece event</p>
          Linked to “{event.title}”. Edit the piece to change its name.
        </div>
      ) : (
        <Input label="Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} placeholder="Spring Recital" />
      )}
      <div>
        <Label>Type</Label>
        <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm">
          <option value="recital">Recital</option>
          <option value="competition">Competition</option>
          <option value="exam">Piano Exam</option>
          <option value="performance">Performance</option>
          <option value="audition">Audition</option>
          <option value="milestone">Milestone</option>
        </select>
      </div>
      <div>
        <Label>Date</Label>
        <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
      </div>
      {!isPiece && (
        <PiecePicker pieces={pieces} pieceIds={pieceIds} setPieceIds={setPieceIds} />
      )}
      <button onClick={save} disabled={saving} className="btn-primary w-full">
        {saving ? 'Saving…' : 'Save changes'}
      </button>
    </Modal>
  );
}