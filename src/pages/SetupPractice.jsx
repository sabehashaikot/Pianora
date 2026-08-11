import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';

// The natural next step after the 5-screen onboarding: move the user from
// learning about Pianora into setting up their actual practice. Adding a
// piece here opens the existing first-piece flow (Planner → FirstPieceSetup),
// which seeds the initial personalized practice plan. Skipping continues into
// the app with no repertoire plan until a piece is added.
export default function SetupPractice() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-md mx-auto">
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <div className="grid place-items-center w-24 h-24 rounded-[28px] bg-gradient-to-br from-primary/12 to-accent/15 mb-8 shadow-lg shadow-primary/10">
          <span className="text-5xl">🎹</span>
        </div>
        <h1 className="font-display text-3xl font-semibold leading-tight">Let's Set Up Your Practice</h1>
        <p className="text-sm text-muted-foreground mt-4 max-w-xs leading-relaxed">
          Add your first piece to get started. Pianora will use your piece, goals, and practice preferences to create your personalized practice plan.
        </p>
      </div>

      <div className="px-6 pb-10 space-y-2.5">
        <button
          onClick={() => navigate('/planner?action=addPiece')}
          className="w-full h-14 rounded-full bg-gradient-to-br from-primary to-[hsl(320,40%,45%)] text-primary-foreground text-base font-semibold shadow-lg shadow-primary/30 flex items-center justify-center gap-2 active:scale-95 transition"
        >
          <Plus className="w-5 h-5" /> Add Your First Piece
        </button>
        <button
          onClick={() => navigate('/')}
          className="w-full py-2.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition"
        >
          Skip for now
        </button>
      </div>
    </div>
  );
}