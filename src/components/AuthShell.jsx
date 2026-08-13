import Logo from '@/components/Logo';

export default function AuthShell({ children, footer }) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-10" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-4">
          <Logo size="3xl" float />
        </div>
        <div className="card p-7">{children}</div>
        {footer && <p className="text-center text-sm text-muted-foreground mt-4">{footer}</p>}
      </div>
    </div>
  );
}