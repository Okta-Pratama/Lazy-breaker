import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '../lib/cn';

/**
 * Kartu: putih polos untuk isi biasa; `tone` + `motif` hanya untuk kartu sorotan
 * (mis. timer berjalan, progres) supaya halaman tidak terasa kaku tanpa jadi ramai (About #155).
 */
const cardVariants = cva('rounded-lg text-card-foreground', {
  variants: {
    tone: {
      default: 'border bg-card',
      sand: 'bg-sand-soft',
      // Keterangan & motif ikut terang di atas charcoal.
      ink: 'bg-ink-panel text-ink-panel-foreground [--muted-foreground:#c9c6bf] [--motif-dot:rgb(233_220_190/0.22)]',
      sky: 'bg-sky-soft',
    },
    motif: {
      none: '',
      rings: 'motif-rings',
      dots: 'motif-dots',
    },
  },
  defaultVariants: { tone: 'default', motif: 'none' },
});

export type CardProps = ComponentProps<'div'> & VariantProps<typeof cardVariants>;

export function Card({ className, tone, motif, ...props }: CardProps) {
  return <div className={cn(cardVariants({ tone, motif }), className)} {...props} />;
}

export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-1 p-5', className)} {...props} />;
}

export function CardTitle({ className, ...props }: ComponentProps<'h3'>) {
  return (
    <h3
      className={cn('text-[15.5px] font-semibold leading-snug tracking-tight', className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: ComponentProps<'p'>) {
  return <p className={cn('text-sm text-muted-foreground', className)} {...props} />;
}

export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('p-5 pt-0', className)} {...props} />;
}
