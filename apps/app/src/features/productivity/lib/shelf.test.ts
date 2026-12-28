import { describe, expect, it } from 'vitest';
import type { NotebookItem } from '@/features/notebooks';
import type { WhiteboardRow } from '@/features/workspace';
import { searchShelf, shelfEntries } from './shelf';

const at = (day: number) => `2026-12-0${String(day)}T00:00:00.000Z`;
const book = (title: string, created: number, edited: number) =>
  ({
    row: { id: title, title, created_at: at(created), updated_at: at(created) },
    pageCount: 1,
    editedAt: at(edited),
  }) as NotebookItem;
const board = (title: string, created: number, updated: number, is_pinned = false) =>
  ({
    id: title,
    title,
    created_at: at(created),
    updated_at: at(updated),
    is_pinned,
  }) as WhiteboardRow;

describe('rak buku dan papan tulis', () => {
  const books = [book('Catatan 10', 1, 5), book('catatan 2', 3, 3)];
  const boards = [board('Alur', 2, 4), board('Zona', 1, 1, true)];
  const titles = (sort: Parameters<typeof shelfEntries>[2]) =>
    shelfEntries(books, boards, sort, 'id').map((e) => e.title);

  it('keduanya bercampur menurut kapan terakhir ditulis, sematan di depan', () => {
    expect(titles('updated')).toEqual(['Zona', 'Catatan 10', 'Alur', 'catatan 2']);
  });
  it('bisa menurut judul atau kapan dibuat', () => {
    expect(titles('title')).toEqual(['Zona', 'Alur', 'catatan 2', 'Catatan 10']);
    expect(titles('created')).toEqual(['Zona', 'catatan 2', 'Alur', 'Catatan 10']);
  });
  it('pencarian berlaku untuk keduanya', () => {
    const all = shelfEntries(books, boards, 'updated', 'id');
    expect(searchShelf(all, ' CATATAN ', 'id')).toHaveLength(2);
    expect(searchShelf(all, 'zon', 'id')).toHaveLength(1);
    expect(searchShelf(all, ' ', 'id')).toHaveLength(4);
  });
});
