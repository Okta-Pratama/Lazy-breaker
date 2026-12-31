/** Tugas hari ini di Produktif: titik-titik di jalur gunungnya (About #273). */
import type { RowOf } from '../schemas';
import { productiveDay, type DayOptions } from './aggregate';
import { dueStatus } from './cards';

type DayCard = Pick<RowOf<'cards'>, 'id' | 'column_id' | 'due_at' | 'completed_at'>;
type DayColumn = Pick<RowOf<'board_columns'>, 'id' | 'board_id' | 'position' | 'is_done_column'>;

export interface DayTasks<T> {
  /** Selesai hari ini. */
  done: T[];
  /** Belum selesai, yang tenggatnya paling dekat dulu. */
  open: T[];
}

/** Kolom sesudah kolom pertama papannya: kartunya sudah mulai dikerjakan. */
function startedColumns(columns: readonly DayColumn[]): Set<string> {
  const first = new Map<string, DayColumn>();
  const open = columns.filter((c) => !c.is_done_column);
  for (const column of open) {
    const known = first.get(column.board_id);
    if (!known || column.position < known.position) first.set(column.board_id, column);
  }
  return new Set(open.filter((c) => first.get(c.board_id) !== c).map((c) => c.id));
}

/**
 * Yang selesai hari ini, ditambah yang perlu dikerjakan hari ini: tenggatnya hari ini atau sudah
 * lewat, kolomnya sudah lewat dari kolom pertama, atau timernya sedang berjalan.
 */
export function dayTasks<T extends DayCard>(
  cards: readonly T[],
  columns: readonly DayColumn[],
  runningCardId: string | null,
  now: Date,
  options: DayOptions,
): DayTasks<T> {
  const today = productiveDay(now, options);
  const started = startedColumns(columns);
  const due = (card: T) => (card.due_at ? Date.parse(card.due_at) : Infinity);
  return {
    done: cards.filter((c) => c.completed_at && productiveDay(c.completed_at, options) === today),
    open: cards
      .filter((c) => {
        if (c.completed_at) return false;
        const status = dueStatus(c.due_at, now, options);
        return (
          status === 'overdue' ||
          status === 'today' ||
          started.has(c.column_id) ||
          c.id === runningCardId
        );
      })
      // Dua kartu tanpa tenggat: Infinity - Infinity bukan angka, jadi urutannya dibiarkan.
      .sort((a, b) => (due(a) === due(b) ? 0 : due(a) - due(b))),
  };
}
