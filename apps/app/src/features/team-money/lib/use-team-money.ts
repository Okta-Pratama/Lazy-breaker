import { teamMoney, type RowOf, type TeamMoney } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { useMemo } from 'react';
import { useData } from '@/app/data/data-context';

export type Project = RowOf<'space_projects'>;
export type Entry = RowOf<'space_money'>;
export type Card = Pick<RowOf<'cards'>, 'id' | 'title' | 'completed_at'>;

export interface TeamMoneyData extends TeamMoney<Project, Entry> {
  /** Termasuk yang sudah dihapus, untuk mengenali catatan yang pindah ke Umum. */
  allProjects: Project[];
  /** Tugas tim yang masih ada, untuk dikaitkan. */
  cards: Card[];
}

/** Catatan uang satu tim; `undefined` selama dibaca dari perangkat. */
export function useTeamMoney(spaceId: string): TeamMoneyData | undefined {
  const { db } = useData();
  const rows = useLiveRows(async () => {
    const [projects, entries, cards] = await Promise.all([
      db.rows('space_projects').where('space_id').equals(spaceId).toArray(),
      db.rows('space_money').where('space_id').equals(spaceId).toArray(),
      db.rows('cards').where('space_id').equals(spaceId).toArray(),
    ]);
    return { projects, entries, cards };
  }, [db, spaceId]);
  return useMemo(() => {
    if (!rows) return undefined;
    const projects = [...rows.projects].sort((a, b) => a.created_at.localeCompare(b.created_at));
    return {
      ...teamMoney(projects, rows.entries),
      allProjects: projects,
      cards: rows.cards
        .filter((c) => c.deleted_at === null)
        .sort((a, b) => a.title.localeCompare(b.title)),
    };
  }, [rows]);
}
