import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { X, ChevronLeft, ArrowRight, Check, Loader2 } from 'lucide-react';
import Logo from '@/components/Logo';
import {
  WelcomeVisual,
  PlannerPreview,
  ProgressPreview,
  PracticePreview,
  CommunityPreview,
} from '@/components/onboarding/SlidePreviews';

const SLIDES = [
  {
    title: 'Welcome to Pianora',
    subtitle: 'Your smart piano practice companion.',
    description: 'Plan your practice, track your progress, and work toward your piano goals.',
    Visual: WelcomeVisual,
  },
  {
    title: 'Your plan adapts with you',
    description:
      'Pianora adjusts your practice plan as you progress — shifting based on what you practice, your reflections, your progress, and even missed days.',
    Visual: PlannerPreview,
  },
  {
    title: 'See your progress',
    description:
      'Track practice activity, completed work, recordings, goals, and growth over time — all in one place.',
    Visual: ProgressPreview,
  },
  {
    title: 'Practice. Reflect. Improve.',
    description:
      'Practice your pieces, record your playing, and reflect on what feels comfortable or needs more work.',
    Visual: PracticePreview,
  },
  {
    title: 'Discover the piano community',
    description:
      'Learn how to find performance opportunities and host your own piano concert fundraiser — and discover ways to get involved beyond your daily practice.',
    Visual: CommunityPreview,
  },
];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const total = SLIDES.length;
  const isLast = step === total - 1;
  const slide = SLIDES[step];
  const Visual = slide.Visual;

  // Marks onboarding complete on the user's account and reloads into the main
  // app. A full reload (not navigate) refreshes the auth context so the
  // Layout's onboarding gate sees the updated flag and doesn't bounce back.
  const complete = async () => {
    setFinishing(true);
    try {
      await base44.auth.updateMe({ onboarding_completed: true });
    } catch {}
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-md mx-auto" style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      {/* Top bar */}
      <div className="flex items-center justify-between px-5 py-4">
        <Logo size="sm" />
        <button
          onClick={complete}
          disabled={finishing}
          className="p-2 -mr-2 text-muted-foreground hover:text-foreground disabled:opacity-50"
          aria-label="Skip onboarding"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Slide content */}
      <div key={step} className="flex-1 flex flex-col px-6 animate-in">
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          <Visual />
          <h1 className="font-display text-2xl font-semibold mt-7">{slide.title}</h1>
          {slide.subtitle && (
            <p className="text-sm font-semibold text-primary mt-1.5">{slide.subtitle}</p>
          )}
          <p className="text-sm text-muted-foreground mt-3 max-w-xs leading-relaxed">
            {slide.description}
          </p>
        </div>
      </div>

      {/* Bottom: page indicator + navigation */}
      <div className="px-6 pb-8 pt-4 space-y-5">
        <div className="flex items-center justify-center gap-2">
          {SLIDES.map((_, i) => (
            <span
              key={i}
              className={`rounded-full transition-all ${
                i === step ? 'w-6 h-2 bg-primary' : 'w-2 h-2 bg-border'
              }`}
            />
          ))}
        </div>
        <div className="flex items-center justify-between gap-3">
          {step > 0 ? (
            <button
              onClick={() => setStep(step - 1)}
              className="text-sm font-semibold text-muted-foreground hover:text-foreground flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
          ) : (
            <button
              onClick={complete}
              disabled={finishing}
              className="text-sm font-semibold text-muted-foreground hover:text-foreground disabled:opacity-50"
            >
              Skip
            </button>
          )}
          {isLast ? (
            <button onClick={complete} disabled={finishing} className="btn-primary px-6">
              {finishing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  Get started <Check className="w-4 h-4" />
                </>
              )}
            </button>
          ) : (
            <button onClick={() => setStep(step + 1)} className="btn-primary px-6">
              Next <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}