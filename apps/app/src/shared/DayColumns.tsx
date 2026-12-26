import { cn } from '@lazy-breaker/ui';
import { useState } from 'react';

export interface DayColumn {
  day: string;
  /** Nama pendek di bawah batangnya: "Sen". */
  label: string;
  value: number;
  /** Batas hari itu; yang lewat digambar merah di atasnya. */
  limit?: number | null;
  /** Bacaan lengkapnya: "Selasa, 2 jam 3 mnt dari jatah 1 jam 30 mnt". */
  text: string;
}

/**
 * Batang per hari pada satu skala. Angkanya tidak ditulis di semua batang: baris di atasnya
 * membacakan hari yang dipilih, mula-mula yang terakhir.
 */
export function DayColumns({ label, columns }: { label: string; columns: readonly DayColumn[] }) {
  const [picked, setPicked] = useState(columns.length - 1);
  const [pointed, setPointed] = useState<number | null>(null);
  const most = Math.max(1, ...columns.map((c) => c.value));
  const height = (value: number) => `${String((value / most) * 100)}%`;
  const shown = pointed ?? picked;
  return (
    <div role="group" aria-label={label} className="@container">
      <p role="status" className="min-h-10 text-sm font-medium text-pretty tabular-nums sm:min-h-5">
        {columns[shown]?.text}
      </p>
      <div className="mt-2 flex gap-1">
        {columns.map((column, i) => {
          const over = Math.max(0, column.value - (column.limit ?? column.value));
          const active = i === shown;
          return (
            <button
              key={column.day}
              type="button"
              aria-label={column.text}
              aria-pressed={i === picked}
              onClick={() => setPicked(i)}
              onPointerEnter={(e) => (e.pointerType === 'mouse' ? setPointed(i) : undefined)}
              onPointerLeave={() => setPointed(null)}
              className="group min-w-0 flex-1 rounded-md text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex h-32 flex-col items-center justify-end gap-0.5 border-b border-input">
                {over > 0 ? (
                  <span
                    data-bar="over"
                    className="w-3/5 max-w-7 min-h-0.5 rounded-t-xs bg-destructive"
                    style={{ height: height(over) }}
                  />
                ) : null}
                {column.value > over ? (
                  <span
                    data-bar="value"
                    className={cn(
                      'w-3/5 max-w-7 min-h-0.5 transition-colors duration-200',
                      over === 0 && 'rounded-t-xs',
                      active ? 'bg-primary' : 'bg-muted-foreground/70',
                    )}
                    style={{ height: height(column.value - over) }}
                  />
                ) : null}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  'block overflow-hidden py-2 whitespace-nowrap',
                  active ? 'font-medium' : 'text-muted-foreground',
                )}
              >
                {/* Huruf besar di layar sempit: cukup huruf depannya, seperti di kalender. */}
                <span className="@max-[12rem]:hidden">{column.label}</span>
                <span className="@min-[12rem]:hidden">{column.label.charAt(0)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
