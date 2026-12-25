import type { KnownBox } from '@lazy-breaker/core';
import type { Editor } from '@tiptap/core';
import { createContext, useContext, useSyncExternalStore } from 'react';
import type { BookSession, PageRow } from './book-session';

export interface BoxRef {
  pageId: string;
  boxId: string;
}
/** Letak kursor yang tetap berlaku setelah tulisannya pindah halaman. */
export type Caret = 'start' | 'end' | { pos: number } | { leaf: number; offset: number };
export interface ActiveBox extends BoxRef {
  /** Diisi saat kursor harus dipasang; objek baru setiap kali. */
  caret?: Caret;
}
/** Kotak tulisan yang baru diketuk dan belum ada isinya, jadi belum disimpan. */
export interface Draft {
  pageId: string;
  id: string;
  x: number;
  y: number;
  w: number;
}
export type PenTool = 'ink' | 'sky' | 'erase';

export interface Book {
  session: BookSession;
  canWrite: boolean;
  /** Layar sentuh: satu ketukan menulis, tahan untuk memilih kotak. */
  touch: boolean;
  scale: number;
  active: ActiveBox | null;
  activate: (box: ActiveBox | null) => void;
  selected: BoxRef | null;
  select: (box: BoxRef | null) => void;
  draft: Draft | null;
  setDraft: (draft: Draft | null) => void;
  pen: PenTool | null;
  /** Halaman yang baru menerima tulisan dari halaman sebelumnya dan perlu diperiksa muat tidaknya. */
  flowing: ReadonlySet<string>;
  flowed: (pageId: string) => void;
  /** Tulisan melewati bawah halaman mulai alinea ke-`leaf`. */
  overflow: (from: BoxRef, editor: Editor, leaf: number, recheck: () => void) => void;
  register: (box: BoxRef, editor: Editor | null) => void;
  editorOf: (box: BoxRef) => Editor | undefined;
  openFormula: (box: BoxRef, editor: Editor, pos: number, latex: string) => void;
  /** Halaman sudah terlalu penuh untuk disimpan. */
  full: () => void;
}

export const BookContext = createContext<Book | null>(null);

export function useBook(): Book {
  const book = useContext(BookContext);
  if (!book) throw new Error('useBook harus dipakai di dalam buku');
  return book;
}

export function useBoxes(session: BookSession, page: Pick<PageRow, 'id'>) {
  return useSyncExternalStore(session.subscribe, () => session.boxes(page.id));
}

export const sameBox = (a: BoxRef | null, b: BoxRef) =>
  a !== null && a.pageId === b.pageId && a.boxId === b.boxId;

export type TextBoxData = Extract<KnownBox, { kind: 'text' }>;
