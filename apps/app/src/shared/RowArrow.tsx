import { ChevronRight } from 'lucide-react';

/** Panah di ujung baris yang membuka halaman atau lembar lain; sama di semua daftar. */
export function RowArrow() {
  return (
    <ChevronRight
      aria-hidden="true"
      className="size-[18px] shrink-0 text-muted-foreground"
      strokeWidth={1.75}
    />
  );
}
