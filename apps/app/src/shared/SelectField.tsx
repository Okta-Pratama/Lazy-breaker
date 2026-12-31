import { cn } from '@lazy-breaker/ui';
import { useId, type ReactNode } from 'react';

export const SELECT_CLASS =
  'h-11 rounded-md border border-input bg-card px-3 text-base font-normal text-ellipsis outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm';

/** Tanggal dan jam di ujung baris. Ikon bawaannya hilang di HP: di sana seluruh isiannya sudah membukanya. */
export const ROW_DATE_CLASS = 'tabular-nums max-sm:[&::-webkit-calendar-picker-indicator]:hidden';

/** Pilihan di ujung baris, tanpa kotak: teksnya selebar yang terpilih dan bidang sentuhnya tetap 44 px. */
export const ROW_SELECT_CLASS =
  'field-sizing-content h-11 min-w-11 -my-2 -mr-2 cursor-pointer rounded-md border border-transparent bg-transparent pl-3 text-right text-base font-normal text-ellipsis text-muted-foreground outline-none hover:text-foreground focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-[0.9375rem]';

/** `<select>` berlabel (label terlihat, mengikuti gaya TextField). */
export function SelectField({
  label,
  value,
  onChange,
  children,
  className,
  hideLabel = false,
  error = null,
  id: ownId,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  className?: string;
  /** Label hanya untuk pembaca layar (mis. di baris anggota yang sudah bernama). */
  hideLabel?: boolean;
  /** Pesan bila belum dipilih saat disimpan. */
  error?: string | null;
  /** Untuk nama yang ditulis di tempat lain dan perlu menunjuk ke sini. */
  id?: string;
}) {
  const newId = useId();
  const id = ownId ?? newId;
  return (
    <label className={cn('flex max-w-full min-w-0 flex-col gap-2 text-sm font-medium', className)}>
      <span className={hideLabel ? 'sr-only' : undefined}>{label}</span>
      <select
        id={id}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={cn(SELECT_CLASS, error && 'border-destructive')}
      >
        {children}
      </select>
      {error ? (
        <span id={`${id}-error`} className="text-destructive">
          {error}
        </span>
      ) : null}
    </label>
  );
}
