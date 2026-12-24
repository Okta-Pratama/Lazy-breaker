import type { ComponentProps } from 'react';
import { cn } from '../lib/cn';

/**
 * Panel charcoal: jawaban terpenting halaman itu. Paling banyak satu per layar (gaya-desain §5).
 * Tombol, garis, dan teks redup di dalamnya menyesuaikan sendiri (lihat `ink-panel` di theme.css).
 */
export function Panel({ className, ...props }: ComponentProps<'section'>) {
  return <section className={cn('ink-panel rounded-xl p-6', className)} {...props} />;
}
