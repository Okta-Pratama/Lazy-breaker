import { localTimeOf, type LocalDay, type RowOf } from '@lazy-breaker/core';

type Card = RowOf<'cards'>;

export interface TeamDeadlines {
  /** Sudah lewat dan belum selesai, yang paling lama dulu. */
  late: Card[];
  days: { day: LocalDay; cards: Card[] }[];
}

/** Tenggat tugas yang belum selesai di papan-papan satu ruang, per hari lokal. */
export function teamDeadlines(
  cards: readonly Card[],
  boards: readonly RowOf<'boards'>[],
  now: Date,
  timeZone: string,
): TeamDeadlines {
  const active = new Set(boards.filter((b) => !b.is_archived).map((b) => b.id));
  const open = cards
    .flatMap((card) =>
      card.due_at && card.completed_at === null && active.has(card.board_id)
        ? [{ card, due: new Date(card.due_at) }]
        : [],
    )
    .sort((a, b) => a.due.getTime() - b.due.getTime());
  const days = new Map<LocalDay, Card[]>();
  for (const { card, due } of open) {
    if (due < now) continue;
    const { day } = localTimeOf(due, timeZone);
    days.set(day, [...(days.get(day) ?? []), card]);
  }
  return {
    late: open.filter((x) => x.due < now).map((x) => x.card),
    days: [...days].map(([day, list]) => ({ day, cards: list })),
  };
}
