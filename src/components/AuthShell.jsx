import { Music2 } from 'lucide-react';

export default function AuthShell({ children, footer }) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <span className="grid place-items-center w-16 h-16 rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/30 mb-3">
            <Music2 className="w-8 h-8" />
          </span>
          <span className="font-display text-2xl font-semibold tracking-tight">Pianora</span>
        </div>
        <div className="card p-7">{children}</div>
        {footer && <p className="text-center text-sm text-muted-foreground mt-6">{footer}</p>}
      </div>
    </div>
  );
}