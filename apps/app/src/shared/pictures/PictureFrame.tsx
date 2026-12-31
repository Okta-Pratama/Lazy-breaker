import { cn } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';

export interface PictureProps {
  className?: string;
}

/**
 * Bingkai gambar kecil yang berdiri di garis tanah (About #275). Murni hiasan: pembaca layar
 * melewatinya, karena judul di sampingnya sudah menyebut isinya. Tepi bawah gambar = garis tanah.
 */
export function PictureFrame({
  viewBox = '0 0 200 130',
  className,
  children,
}: PictureProps & { viewBox?: string; children: ReactNode }) {
  return (
    <svg viewBox={viewBox} aria-hidden="true" className={cn('block h-auto', className)}>
      {children}
    </svg>
  );
}
