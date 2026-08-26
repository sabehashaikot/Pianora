import { useState } from 'react';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * A mobile-friendly bottom-sheet dropdown that replaces native <select> controls.
 * Opens a vaul Drawer from the bottom of the screen with a scrollable option list.
 */
export function BottomSheetSelect({
  value,
  onChange,
  options,
  placeholder = 'Select…',
  label,
  triggerClassName = '',
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => String(o.value) === String(value));
  const displayLabel = selected?.label ?? placeholder;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm flex items-center justify-between text-left',
          triggerClassName,
        )}
      >
        <span className={cn('truncate', !selected && 'text-muted-foreground')}>{displayLabel}</span>
        <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0 ml-2" />
      </button>
      <Drawer open={open} onOpenChange={setOpen} shouldScaleBackground={false}>
        <DrawerContent className="max-w-md mx-auto rounded-t-3xl">
          {label && (
            <DrawerHeader className="text-center">
              <DrawerTitle>{label}</DrawerTitle>
            </DrawerHeader>
          )}
          <div className="px-2 pb-6 max-h-[60vh] overflow-y-auto overscroll-y-contain">
            {options.map((opt) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    'w-full flex items-center justify-between px-4 py-3.5 rounded-2xl text-sm font-medium text-left transition active:scale-[0.98]',
                    isSelected ? 'bg-primary/10 text-primary' : 'hover:bg-secondary',
                  )}
                >
                  <span>{opt.label}</span>
                  {isSelected && <Check className="w-4 h-4 text-primary flex-shrink-0" />}
                </button>
              );
            })}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}