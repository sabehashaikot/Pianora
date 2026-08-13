import { Plus, X } from 'lucide-react';
import { Label } from './FormPrimitives';
import { BottomSheetSelect } from '@/components/ui/bottom-sheet-select';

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
            <BottomSheetSelect
              value={id}
              onChange={(v) => update(i, v)}
              options={[{ value: '', label: '— Select a piece —' }, ...(pieces || []).map((p) => ({ value: p.id, label: p.title }))]}
              label="Piece"
              triggerClassName="flex-1 mt-0 w-auto"
            />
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