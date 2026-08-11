import { Flame, Clock, Mic, Play, Heart, CalendarDays } from 'lucide-react';

// A small "phone frame" wrapper that gives each in-app preview a consistent
// device-like card so the onboarding visuals read as glimpses of real screens.
function PhoneFrame({ children }) {
  return (
    <div className="w-[264px] rounded-[2rem] border border-border/60 bg-card shadow-[0_12px_44px_-14px_rgba(91,62,140,0.4)] overflow-hidden">
      <div className="px-4 py-4 space-y-3">{children}</div>
    </div>
  );
}

function MiniStat({ icon: Icon, value, tone }) {
  const tones = {
    accent: 'bg-accent/15 text-accent',
    primary: 'bg-primary/10 text-primary',
    muted: 'bg-secondary text-muted-foreground',
  };
  return (
    <div className="rounded-2xl bg-secondary/40 p-2 text-center">
      <span className={`grid place-items-center w-6 h-6 rounded-lg mx-auto mb-1 ${tones[tone]}`}>
        <Icon className="w-3 h-3" />
      </span>
      <span className="text-[11px] font-bold">{value}</span>
    </div>
  );
}

export function WelcomeVisual() {
  return (
    <div className="grid place-items-center w-28 h-28 rounded-full bg-gradient-to-br from-primary to-[hsl(320,40%,45%)] shadow-xl shadow-primary/30">
      <span className="text-5xl">🎹</span>
    </div>
  );
}

export function PlannerPreview() {
  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  return (
    <PhoneFrame>
      <div className="flex items-center justify-between">
        <span className="font-display text-sm font-semibold text-primary">This Week</span>
        <CalendarDays className="w-4 h-4 text-muted-foreground" />
      </div>
      <div className="flex justify-between">
        {days.map((d, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <span className="text-[9px] text-muted-foreground">{d}</span>
            <span
              className={`grid place-items-center w-6 h-6 rounded-full text-[10px] font-bold ${
                i === 2
                  ? 'bg-primary text-primary-foreground'
                  : i < 2
                  ? 'bg-primary/10 text-primary'
                  : 'bg-secondary text-muted-foreground'
              }`}
            >
              {i + 8}
            </span>
          </div>
        ))}
      </div>
      <div className="space-y-2 pt-1">
        <div className="rounded-2xl bg-secondary/60 p-2.5 flex items-center gap-2">
          <span className="pill bg-primary/10 text-primary text-[9px]">med</span>
          <span className="text-[11px] font-semibold flex-1 truncate">Hanon · slow practice</span>
          <span className="text-[9px] text-muted-foreground">10m</span>
        </div>
        <div className="rounded-2xl bg-secondary/60 p-2.5 flex items-center gap-2">
          <span className="pill bg-accent/15 text-accent-foreground text-[9px]">high</span>
          <span className="text-[11px] font-semibold flex-1 truncate">Moonlight · m.20–35</span>
          <span className="text-[9px] text-muted-foreground">15m</span>
        </div>
      </div>
    </PhoneFrame>
  );
}

export function ProgressPreview() {
  const bars = [40, 65, 30, 80, 55, 90, 70];
  const labels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  return (
    <PhoneFrame>
      <div className="grid grid-cols-3 gap-2">
        <MiniStat icon={Flame} value="7" tone="accent" />
        <MiniStat icon={Clock} value="3.2h" tone="primary" />
        <MiniStat icon={Mic} value="12" tone="muted" />
      </div>
      <div className="rounded-2xl bg-secondary/40 p-3">
        <div className="flex items-end justify-between gap-1.5 h-16">
          {bars.map((h, i) => (
            <div key={i} className="flex-1 rounded-t-md bg-primary" style={{ height: `${h}%` }} />
          ))}
        </div>
        <div className="flex justify-between mt-1">
          {labels.map((d, i) => (
            <span key={i} className="text-[8px] text-muted-foreground">{d}</span>
          ))}
        </div>
      </div>
    </PhoneFrame>
  );
}

export function PracticePreview() {
  return (
    <PhoneFrame>
      <div className="text-center">
        <div className="font-display text-3xl font-semibold text-primary tabular-nums">15:00</div>
        <p className="text-[10px] text-muted-foreground">of 15 min target</p>
      </div>
      <div className="flex justify-center">
        <div className="grid place-items-center w-12 h-12 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30">
          <Play className="w-5 h-5" />
        </div>
      </div>
      <div className="space-y-1.5 pt-1">
        <p className="text-[10px] font-semibold text-muted-foreground text-center">How did it feel?</p>
        <div className="flex gap-1.5 justify-center">
          <span className="pill bg-emerald-100 text-emerald-700 text-[9px]">Easy</span>
          <span className="pill bg-primary/10 text-primary text-[9px]">Comfortable</span>
          <span className="pill bg-accent/15 text-accent-foreground text-[9px]">Needs work</span>
        </div>
      </div>
    </PhoneFrame>
  );
}

export function CommunityPreview() {
  return (
    <PhoneFrame>
      <div className="flex items-center gap-2">
        <Heart className="w-4 h-4 text-primary" />
        <span className="font-display text-sm font-semibold text-primary">Community Corner</span>
      </div>
      <div className="space-y-2">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">
          Performance opportunities
        </p>
        <div className="rounded-2xl bg-secondary/60 p-2.5 flex items-center gap-2">
          <span className="grid place-items-center w-8 h-8 rounded-full bg-amber-100 text-base flex-shrink-0">🎻</span>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold truncate">Senior Center Recital</p>
            <p className="text-[9px] text-muted-foreground">Volunteer · Sat, Aug 23</p>
          </div>
        </div>
        <div className="rounded-2xl bg-secondary/60 p-2.5 flex items-center gap-2">
          <span className="grid place-items-center w-8 h-8 rounded-full bg-teal-100 text-base flex-shrink-0">🏆</span>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold truncate">Fall Competition</p>
            <p className="text-[9px] text-muted-foreground">Competition · Oct 15</p>
          </div>
        </div>
      </div>
      <div className="rounded-2xl bg-primary/8 p-2.5 flex items-center gap-2">
        <span className="grid place-items-center w-8 h-8 rounded-full bg-primary/15 text-base flex-shrink-0">⏱️</span>
        <div className="flex-1">
          <p className="text-[10px] font-semibold text-primary">Volunteer hours</p>
          <p className="text-[9px] text-muted-foreground">12.5 hours logged</p>
        </div>
        <span className="text-[11px] font-bold text-primary">+ Log</span>
      </div>
    </PhoneFrame>
  );
}