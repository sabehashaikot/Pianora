import { X } from 'lucide-react';
import ReflectionGroup from './ReflectionGroup';

export default function ReflectionJournalModal({ groups, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div className="w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl p-5 space-y-3 max-h-[90vh] overflow-y-auto animate-in" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between sticky -top-5 -mx-5 px-5 pt-2 pb-2 bg-card z-10">
          <h3 className="font-display text-lg font-semibold">All reflections</h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-secondary"><X className="w-5 h-5" /></button>
        </div>
        {groups.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No reflections yet.</p>
        ) : (
          <div className="space-y-2.5">
            {groups.map((g) => (
              <ReflectionGroup key={g.date} date={g.date} reflections={g.reflections} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}