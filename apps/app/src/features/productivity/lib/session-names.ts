import type { RowOf } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useActivityTypes } from './hooks';

type Session = Pick<
  RowOf<'activity_sessions'>,
  'note' | 'card_id' | 'book_id' | 'activity_type_id'
>;

export interface SessionName {
  title: string;
  /** Keterangan yang belum disebut di namanya, supaya tidak tertulis dua kali. */
  about: string[];
}

/**
 * Nama sebuah catatan waktu: yang ditulis sendiri, atau judul tugas dan bukunya, dan bila tidak ada,
 * nama jenisnya. `undefined` = memuat.
 */
export function useSessionNames(): ((session: Session) => SessionName) | undefined {
  const { t } = useTranslation();
  const { db } = useData();
  const types = useActivityTypes();
  const titles = useLiveRows(async () => {
    const [cards, books] = await Promise.all([
      db.rows('cards').toArray(),
      db.rows('books').toArray(),
    ]);
    return new Map([...cards, ...books].map((row) => [row.id, row.title]));
  }, [db]);

  const name = useCallback(
    (session: Session): SessionName => {
      const type = types?.find((x) => x.id === session.activity_type_id)?.name;
      const work = titles?.get(session.card_id ?? session.book_id ?? '');
      const title = session.note ?? work ?? type ?? t('focus.log.untitled');
      return { title, about: [type, work].flatMap((x) => (x && x !== title ? [x] : [])) };
    },
    [types, titles, t],
  );
  return types && titles ? name : undefined;
}
