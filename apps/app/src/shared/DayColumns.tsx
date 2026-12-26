import { cn } from '@lazy-breaker/ui';
import { useId, useState } from 'react';

export interface DayColumn {
  /** Tanda unik kolomnya: tanggal, atau jamnya. */
  day: string;
  /** Nama pendek di bawah batangnya: "Sen". Boleh kosong bila batangnya banyak. */
  label: string;
  value: number;
  /** Batas hari itu; yang lewat digambar merah di atasnya. */
  limit?: number | null;
  /** Isi batangnya dari bawah ke atas; tanpa ini satu warna. */
  parts?: readonly { key: string; value: number; color: string }[];
  /** Bacaan lengkapnya: "Selasa, 2 jam 3 mnt dari jatah 1 jam 30 mnt". */
  text: string;
}

/**
 * Batang per hari (atau per jam) pada satu skala. Angkanya tidak ditulis di semua batang: baris di
 * atasnya membacakan yang dipilih. Pilihannya radio asli, jadi bisa diketuk, ditunjuk, dan dipindah
 * dengan tombol panah, dan papan ketik cukup berhenti sekali di sini.
 */
export function DayColumns({
  label,
  columns,
  initial = columns.length - 1,
  line,
}: {
  label: string;
  columns: readonly DayColumn[];
  /** Yang dibacakan mula-mula; bawaannya yang terakhir. */
  initial?: number;
  /** Garis target melintang di semua batang, dengan namanya di atas gambar. */
  line?: { value: number; label: string };
}) {
  const name = useId();
  const [picked, setPicked] = useState(initial);
  const [pointed, setPointed] = useState<number | null>(null);
  const most = Math.max(1, line?.value ?? 0, ...columns.map((c) => c.value));
  const percent = (value: number) => `${String((value / most) * 100)}%`;
  const shown = pointed ?? picked;
  const dense = columns.length > 14;
  return (
    <div className="@container">
      <p className="min-h-10 text-sm font-medium text-pretty tabular-nums sm:min-h-5">
        {columns[shown]?.text}
      </p>
      {line ? (
        <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
          <span aria-hidden="true" className="h-px w-4 bg-foreground" />
          {line.label}
        </p>
      ) : null}
      <div
        role="radiogroup"
        aria-label={label}
        className={cn('relative mt-3 flex', dense ? 'gap-0.5' : 'gap-1')}
      >
        {columns.map((column, i) => {
          const over = Math.max(0, column.value - (column.limit ?? column.value));
          const active = i === shown;
          const bar = cn('min-h-0.5', dense ? 'w-full max-w-4' : 'w-3/5 max-w-7');
          return (
            <label
              key={column.day}
              onPointerEnter={(e) => (e.pointerType === 'mouse' ? setPointed(i) : undefined)}
              onPointerLeave={() => setPointed(null)}
              className={cn(
                'relative min-w-0 flex-1 cursor-pointer rounded-md text-center text-xs has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                column.parts && active && 'bg-secondary',
              )}
            >
              <input
                type="radio"
                name={name}
                aria-label={column.text}
                checked={i === picked}
                onChange={() => setPicked(i)}
                className="sr-only"
              />
              <span className="flex h-32 flex-col items-center justify-end gap-0.5 border-b border-input">
                {column.parts ? (
                  <span
                    data-bar="value"
                    className={cn(bar, 'flex flex-col-reverse overflow-hidden rounded-t-xs')}
                    style={{ height: percent(column.value) }}
                  >
                    {column.parts.map((part, at) => (
                      <span
                        key={part.key}
                        data-part={part.key}
                        // Celah antarbagian di dalam tingginya sendiri, supaya batangnya tidak
                        // tampak melewati garis target yang belum tercapai.
                        className={cn('min-h-0', at > 0 && 'border-b-2 border-background')}
                        style={{ background: part.color, flex: `${String(part.value)} 1 0%` }}
                      />
                    ))}
                  </span>
                ) : (
                  <>
                    {over > 0 ? (
                      <span
                        data-bar="over"
                        className={cn(bar, 'rounded-t-xs bg-destructive')}
                        style={{ height: percent(over) }}
                      />
                    ) : null}
                    {column.value > over ? (
                      <span
                        data-bar="value"
                        className={cn(
                          bar,
                          'transition-colors duration-200',
                          over === 0 && 'rounded-t-xs',
                          active ? 'bg-primary' : 'bg-muted-foreground/70',
                        )}
                        style={{ height: percent(column.value - over) }}
                      />
                    ) : null}
                  </>
                )}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  'flex justify-center py-2 whitespace-nowrap',
                  // Label yang jarang boleh melebar ke kolom di sebelahnya yang kosong.
                  dense ? 'h-9' : 'overflow-hidden',
                  active ? 'font-medium' : 'text-muted-foreground',
                )}
              >
                {dense ? (
                  <span className="w-0 text-center [text-indent:-0.6em]">{column.label}</span>
                ) : (
                  <>
                    {/* Huruf besar di layar sempit: cukup huruf depannya, seperti di kalender. */}
                    <span className="@max-[12rem]:hidden">{column.label}</span>
                    <span className="@min-[12rem]:hidden">{column.label.charAt(0)}</span>
                  </>
                )}
              </span>
            </label>
          );
        })}
        {line ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 h-px bg-foreground"
            style={{ top: `calc(8rem * ${String(1 - line.value / most)})` }}
          />
        ) : null}
      </div>
    </div>
  );
}
