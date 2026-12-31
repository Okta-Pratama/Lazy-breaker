import { cn } from '@lazy-breaker/ui';

export type Tone = 'ink' | 'paper';

/** Bentuk tombol landing. Dipakai juga oleh tautan, bersama `SketchFrame` di dalamnya. */
export const sketchButton = (tone: Tone, className?: string) =>
  cn(
    'relative isolate inline-flex min-h-12 max-w-full items-center justify-center px-6 py-2 text-center text-lg leading-snug transition-transform duration-200 ease-out outline-none hover:-rotate-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 motion-reduce:hover:rotate-0',
    tone === 'ink' ? 'text-primary-foreground' : 'text-foreground',
    className,
  );
