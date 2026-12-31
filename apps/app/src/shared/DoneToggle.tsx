import { Button, cn } from '@lazy-breaker/ui';
import { Circle, CircleCheck, CircleMinus } from 'lucide-react';

/**
 * Lingkaran di sebuah baris: sekali tekan selesai, sekali lagi batal. Bidang sentuhnya 44px, tetapi
 * tempatnya di halaman hanya setinggi satu baris judul, jadi barisnya tidak ikut meninggi.
 */
export function DoneToggle({
  done,
  skipped = false,
  label,
  onToggle,
  className,
}: {
  done: boolean;
  /** Sudah ditandai, tetapi bukan selesai (dilewati, tidak hadir). */
  skipped?: boolean;
  label: string;
  onToggle: () => void;
  className?: string;
}) {
  const Icon = done ? CircleCheck : skipped ? CircleMinus : Circle;
  return (
    <Button
      variant="ghost"
      size="icon"
      role="checkbox"
      aria-checked={done}
      aria-label={label}
      onClick={onToggle}
      // Tautan judulnya membentang sebaris penuh; tombol ini harus tetap di atasnya.
      // Lebarnya tidak ikut kolom yang sempit, supaya bidang sentuhnya tetap 44px.
      className={cn('z-10 -m-[0.6875rem] max-w-none', className)}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          'size-[1.375rem]',
          done
            ? 'animate-in text-card duration-200 zoom-in-75 [&>circle]:fill-done [&>circle]:stroke-done'
            : 'text-muted-foreground',
        )}
        strokeWidth={1.75}
      />
    </Button>
  );
}
