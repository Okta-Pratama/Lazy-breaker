import type { RowOf } from '@lazy-breaker/core';
import type { LazyBreakerDb } from '@lazy-breaker/db';

export type SearchKind =
  'schedule' | 'meeting' | 'card' | 'board' | 'whiteboard' | 'notebook' | 'book' | 'finance';

export interface SearchHit {
  key: string;
  kind: SearchKind;
  title: string;
  detail: string | null;
  href: string;
}

export const MIN_QUERY = 2;
const PER_KIND = 8;

const normalize = (text: string) => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();

/** Semua kata harus ada; judul yang diawali kata pertama tampil lebih dulu. */
export function matchScore(query: string, title: string, extra: string | null): number {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const head = normalize(title);
  const all = `${head} ${normalize(extra ?? '')}`;
  const [first] = words;
  if (first === undefined || !words.every((word) => all.includes(word))) return 0;
  if (head.startsWith(first)) return 3;
  return words.every((word) => head.includes(word)) ? 2 : 1;
}

/** Cari di data lokal, jadi tetap jalan tanpa internet. */
export async function searchAll(
  db: LazyBreakerDb,
  query: string,
  labels: {
    formatAmount: (amount: number) => string;
    describeEvent: (event: RowOf<'events'> | RowOf<'space_meetings'>) => string;
  },
): Promise<SearchHit[]> {
  if (query.trim().length < MIN_QUERY) return [];
  const live = <T extends { deleted_at: string | null }>(rows: T[]) =>
    rows.filter((row) => row.deleted_at === null);
  const [
    events,
    cards,
    boards,
    whiteboards,
    books,
    expenses,
    incomes,
    goals,
    meetings,
    spaces,
    notebooks,
    pages,
  ] = await Promise.all([
    db.rows('events').toArray().then(live),
    db.rows('cards').toArray().then(live),
    db.rows('boards').toArray().then(live),
    db.rows('whiteboards').toArray().then(live),
    db.rows('books').toArray().then(live),
    db.rows('finance_expenses').toArray().then(live),
    db.rows('finance_incomes').toArray().then(live),
    db.rows('finance_goals').toArray().then(live),
    db.rows('space_meetings').toArray().then(live),
    db.rows('spaces').toArray().then(live),
    db.rows('notebooks').toArray().then(live),
    db.rows('notebook_pages').toArray().then(live),
  ]);
  const spaceName = new Map(spaces.map((s) => [s.id, s.name]));
  const pagesOf = Map.groupBy(
    pages.sort((a, b) => a.position - b.position),
    (p) => p.notebook_id,
  );
  const pageText = (p: RowOf<'notebook_pages'>) =>
    [p.title, p.plain_text].filter(Boolean).join(' ');
  const boardTitle = new Map(boards.map((b) => [b.id, b.title]));

  const candidates: (SearchHit & { extra: string | null })[] = [
    ...events
      .filter((e) => e.kind !== 'step')
      .map((e) => ({
        key: e.id,
        kind: 'schedule' as const,
        title: e.title,
        detail: [labels.describeEvent(e), e.location].filter(Boolean).join(', '),
        extra: [e.location, e.description].filter(Boolean).join(' '),
        href: `/schedule/${e.id}`,
      })),
    ...meetings.map((m) => ({
      key: m.id,
      kind: 'meeting' as const,
      title: m.title,
      detail: [spaceName.get(m.space_id), labels.describeEvent(m)].filter(Boolean).join(', '),
      extra: [spaceName.get(m.space_id), m.location].filter(Boolean).join(' '),
      href: `/schedule/meeting/${m.id}`,
    })),
    ...cards.map((c) => ({
      key: c.id,
      kind: 'card' as const,
      title: c.title,
      detail: boardTitle.get(c.board_id) ?? null,
      extra: [c.description, ...c.labels].filter(Boolean).join(' '),
      href: `/focus/boards/${c.board_id}?card=${c.id}`,
    })),
    ...boards.map((b) => ({
      key: b.id,
      kind: 'board' as const,
      title: b.title,
      detail: null,
      extra: null,
      href: `/focus/boards/${b.id}`,
    })),
    ...whiteboards.map((b) => ({
      key: b.id,
      kind: 'whiteboard' as const,
      title: b.title,
      detail: null,
      extra: null,
      href: `/workspace/${b.id}`,
    })),
    ...notebooks.map((n) => {
      const own = pagesOf.get(n.id) ?? [];
      // Langsung ke halaman yang memuat katanya.
      const page = own.find((p) => matchScore(query, pageText(p), null) > 0);
      return {
        key: n.id,
        kind: 'notebook' as const,
        title: n.title,
        detail: page?.title ?? null,
        extra: own.map(pageText).join(' '),
        href: page ? `/notebooks/${n.id}?page=${page.id}` : `/notebooks/${n.id}`,
      };
    }),
    ...books.map((b) => ({
      key: b.id,
      kind: 'book' as const,
      title: b.title,
      detail: b.author,
      extra: b.author,
      href: `/books/${b.id}`,
    })),
    ...[...expenses, ...incomes].flatMap((row) =>
      row.note
        ? [
            {
              key: row.id,
              kind: 'finance' as const,
              title: row.note,
              detail: labels.formatAmount(row.amount),
              extra: null,
              href: 'received_on' in row ? '/finance/income' : `/finance/expense/${row.id}`,
            },
          ]
        : [],
    ),
    ...goals.map((g) => ({
      key: g.id,
      kind: 'finance' as const,
      title: g.name,
      detail: labels.formatAmount(g.target_amount),
      extra: null,
      href: '/finance/goals',
    })),
  ];

  const used = new Map<SearchKind, number>();
  return candidates
    .map((hit) => ({ hit, score: matchScore(query, hit.title, hit.extra) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.hit.title.localeCompare(b.hit.title))
    .filter(({ hit }) => {
      const n = (used.get(hit.kind) ?? 0) + 1;
      used.set(hit.kind, n);
      return n <= PER_KIND;
    })
    .map(({ hit }) => ({
      key: hit.key,
      kind: hit.kind,
      title: hit.title,
      detail: hit.detail,
      href: hit.href,
    }));
}
