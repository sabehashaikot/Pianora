import { Plus, X } from 'lucide-react';
import { Label } from './FormPrimitives';

// Multi-piece selector used by the Add Event / Edit Event flows so an event
// (recital, competition, …) can be linked to several pieces at once.
export default function PiecePicker({ pieces, pieceIds, setPieceIds, label = 'What piece(s) are you going to play?' }) {
  const update = (i, val) => setPieceIds((prev) => prev.map((p, idx) => (idx === i ? val : p)));
  const remove = (i) => setPieceIds((prev) => prev.filter((_, idx) => idx !== i));
  const add = () => setPieceIds((prev) => [...prev, '']);

  return (
    <div>
      <Label>{label}</Label>
      <div className="mt-1 space-y-2">
        {pieceIds.map((id, i) => (
          <div key={i} className="flex items-center gap-2">
            <select
              value={id}
              onChange={(e) => update(i, e.target.value)}
              className="flex-1 rounded-2xl border border-input bg-background px-4 py-2.5 text-sm"
            >
              <option value="">— Select a piece —</option>
              {(pieces || []).map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
            {pieceIds.length > 1 && (
              <button type="button" onClick={() => remove(i)} className="p-2 text-muted-foreground hover:text-destructive flex-shrink-0">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>
      <button type="button" onClick={add} className="btn-ghost w-full text-sm mt-2">
        <Plus className="w-4 h-4" /> Add another piece
      </button>
    </div>
  );
}