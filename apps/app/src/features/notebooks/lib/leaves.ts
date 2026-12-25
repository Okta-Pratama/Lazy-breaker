import type { Editor } from '@tiptap/core';
import type { Caret } from './book-context';

const LEAVES = new Set(['paragraph', 'heading', 'codeBlock', 'table']);

/** Alinea, judul, kode, dan tabel di dalam tulisan, urut dari atas. */
export function leavesOf(editor: Editor): { pos: number; size: number; type: string }[] {
  const leaves: { pos: number; size: number; type: string }[] = [];
  editor.state.doc.descendants((node, pos) => {
    if (!LEAVES.has(node.type.name)) return true;
    leaves.push({ pos, size: node.nodeSize, type: node.type.name });
    return false;
  });
  return leaves;
}

/** Kursor sebagai "huruf ke-n di alinea ke-m", supaya bisa dipasang lagi di halaman lain. */
export function caretFrom(editor: Editor, firstLeaf: number): Caret | null {
  const { from } = editor.state.selection;
  const leaf = leavesOf(editor).findIndex((l) => from >= l.pos && from <= l.pos + l.size);
  const start = leavesOf(editor)[leaf]?.pos;
  return leaf >= firstLeaf && start !== undefined
    ? { leaf: leaf - firstLeaf, offset: from - start }
    : null;
}
