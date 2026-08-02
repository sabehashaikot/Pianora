import { useState } from "react";
import { Loader2, Plus, X, ArrowLeft, Music2 } from "lucide-react";
import AuthShell from "@/components/AuthShell";

const PRIORITY_OPTIONS = [
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const GOAL_OPTIONS = [
  "Competition",
  "Recital",
  "Piano Exam",
  "Performance",
  "Personal Learning",
];

const EMPTY_PIECE = {
  title: "",
  composer: "",
  priority: "medium",
  goal: "Personal Learning",
  performance_date: "",
};

export default function PracticeSetup({ creating, error, onCreatePlan, onBack }) {
  const [pieces, setPieces] = useState([{ ...EMPTY_PIECE }]);
  const [localError, setLocalError] = useState("");

  if (creating) {
    return (
      <AuthShell>
        <div className="flex flex-col items-center py-10 text-center">
          <Loader2 className="w-10 h-10 text-primary animate-spin mb-5" />
          <h1 className="font-display text-xl font-semibold">
            Creating your personalized practice plan…
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            Tailoring Cadence to your goals, schedule, and pieces.
          </p>
        </div>
      </AuthShell>
    );
  }

  const updatePiece = (idx, field, value) => {
    setPieces((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, [field]: value } : p))
    );
  };

  const addPiece = () => setPieces((prev) => [...prev, { ...EMPTY_PIECE }]);

  const removePiece = (idx) =>
    setPieces((prev) => prev.filter((_, i) => i !== idx));

  const handleCreate = () => {
    setLocalError("");
    const valid = pieces.filter((p) => p.title.trim());
    if (valid.length === 0) {
      setLocalError("Add at least one piece you're currently practicing");
      return;
    }
    onCreatePlan(valid);
  };

  const displayError = error || localError;

  return (
    <AuthShell>
      <button
        onClick={onBack}
        className="text-xs font-semibold text-muted-foreground hover:text-foreground transition mb-4 flex items-center gap-1"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to profile
      </button>

      <h1 className="font-display text-2xl font-semibold">
        Let's Build Your First Practice Plan
      </h1>
      <p className="text-sm text-muted-foreground mt-1 mb-6">
        Tell us what you're currently practicing so Cadence can create a
        personalized plan.
      </p>

      {displayError && (
        <div className="mb-4 p-3 rounded-2xl bg-destructive/10 text-destructive text-sm">
          {displayError}
        </div>
      )}

      <div className="space-y-4">
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
          What are you currently practicing?
        </label>

        {pieces.map((piece, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-border/60 bg-secondary/30 p-4 space-y-3"
          >
            <div className="flex items-start gap-2">
              <span className="grid place-items-center w-9 h-9 rounded-xl bg-primary/10 text-primary flex-shrink-0 mt-0.5">
                <Music2 className="w-4 h-4" />
              </span>
              <input
                type="text"
                placeholder="Piece title (required)"
                value={piece.title}
                onChange={(e) => updatePiece(idx, "title", e.target.value)}
                className="flex-1 rounded-2xl border border-input bg-background px-4 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {pieces.length > 1 && (
                <button
                  onClick={() => removePiece(idx)}
                  className="p-2 text-muted-foreground hover:text-destructive rounded-full hover:bg-destructive/10 flex-shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <input
              type="text"
              placeholder="Composer (optional)"
              value={piece.composer}
              onChange={(e) => updatePiece(idx, "composer", e.target.value)}
              className="w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                  Priority
                </label>
                <select
                  value={piece.priority}
                  onChange={(e) => updatePiece(idx, "priority", e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {PRIORITY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                  Goal
                </label>
                <select
                  value={piece.goal}
                  onChange={(e) => updatePiece(idx, "goal", e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {GOAL_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                Performance Date (Optional)
              </label>
              <input
                type="date"
                value={piece.performance_date}
                onChange={(e) =>
                  updatePiece(idx, "performance_date", e.target.value)
                }
                className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
        ))}

        <button
          onClick={addPiece}
          className="btn-ghost w-full text-sm"
        >
          <Plus className="w-4 h-4" /> Add another piece
        </button>

        <button
          onClick={handleCreate}
          className="btn-primary w-full h-12"
        >
          Create my practice plan
        </button>
      </div>
    </AuthShell>
  );
}