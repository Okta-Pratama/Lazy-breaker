import { docText, isEmptyDoc, MAIN_BOX, TEXT_BOTTOM, type DocNode } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import { Editor } from '@tiptap/core';
import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { sameBox, useBook, type Caret, type TextBoxData } from '../lib/book-context';
import { bookExtensions, EMPTY_DOC } from '../lib/extensions';
import { leavesOf } from '../lib/leaves';

function placeCaret(editor: Editor, caret: Caret) {
  const { commands, view } = editor;
  // `commands.focus` menunda fokusnya satu frame di laptop. Huruf yang diketik di sela itu masuk ke
  // halaman lama lalu hilang, jadi kursor dan fokusnya dipasang saat ini juga.
  if (caret === 'start' || caret === 'end') commands.focus(caret);
  else if ('pos' in caret) commands.setTextSelection(caret.pos);
  else commands.setTextSelection((leavesOf(editor)[caret.leaf]?.pos ?? 0) + caret.offset);
  view.focus();
  commands.scrollIntoView();
}

/** Satu kotak tulisan. Letaknya diurus `BoxFrame`; di sini isinya. */
export function TextBox({
  pageId,
  box,
  stored,
}: {
  pageId: string;
  box: Omit<TextBoxData, 'doc'> & { doc?: DocNode };
  /** false = kotak baru yang belum disimpan. */
  stored: boolean;
}) {
  const { t } = useTranslation();
  const book = useBook();
  const { canWrite, touch } = book;
  const boxId = box.id;
  const ref = { pageId, boxId };
  const active = sameBox(book.active, ref);
  const isMain = boxId === MAIN_BOX;
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<Editor | null>(null);
  /** Isi terakhir yang berasal dari editor ini; selain itu berarti perubahan dari luar. */
  const own = useRef<DocNode | undefined>(box.doc);
  const editable = canWrite && book.pen === null && (active || !touch);

  // Editor dibuat sekali; semua panggilannya membaca keadaan terbaru lewat sini.
  const latest = useRef({ book, box, stored });
  useEffect(() => {
    latest.current = { book, box, stored };
  });

  const check = useRef<() => boolean>(() => false);
  useEffect(() => {
    if (!host.current) return;
    const extensions = bookExtensions({
      onOpen: (e, pos, latex) => {
        if (latest.current.book.canWrite)
          latest.current.book.openFormula({ pageId, boxId }, e, pos, latex);
      },
      label: (latex) => t('notebooks.formulaLabel', { latex }),
      taskLabel: (text) => t('notebooks.taskLabel', { text }),
    });
    const created = new Editor({
      element: host.current,
      extensions,
      content: own.current ?? EMPTY_DOC,
      editable: false,
      injectCSS: false,
      editorProps: {
        attributes: { 'aria-label': t(isMain ? 'notebooks.mainText' : 'notebooks.boxText') },
        handleKeyDown: (_view, event) => {
          if (event.key !== 'Escape' || event.isComposing) return false;
          latest.current.book.select({ pageId, boxId });
          return true;
        },
      },
      onUpdate: ({ editor: e }) => {
        const now = latest.current;
        const doc = e.getJSON() as DocNode;
        const previous = own.current;
        own.current = doc;
        const empty = isMain && isEmptyDoc(doc);
        if (empty && !now.stored) return;
        const saved = now.book.session.change(
          [{ pageId, id: boxId, box: empty ? null : { ...now.box, doc, text: docText(doc) } }],
          // Baris baru memulai langkah Urungkan baru, supaya sekali tekan tidak membuang separuh halaman.
          `ketik:${pageId}:${boxId}:${String(leavesOf(e).length)}`,
        );
        if (!saved) {
          own.current = previous;
          e.commands.setContent(previous ?? EMPTY_DOC, { emitUpdate: false });
          now.book.full();
          return;
        }
        requestAnimationFrame(() => check.current());
      },
      onFocus: () => {
        const now = latest.current.book;
        if (!sameBox(now.active, { pageId, boxId })) now.activate({ pageId, boxId });
      },
    });
    editor.current = created;

    // Ukur apakah tulisannya melewati bawah halaman; bila ya, sisanya pindah ke halaman berikutnya.
    check.current = () => {
      const sheet = host.current?.closest('.nb-sheet')?.getBoundingClientRect();
      const { scale } = latest.current.book;
      if (created.isDestroyed || !sheet || sheet.height === 0) return false;
      const limit = TEXT_BOTTOM + 4;
      const leaves = leavesOf(created);
      const over = leaves.findIndex(({ pos }) => {
        const dom = created.view.nodeDOM(pos);
        return (
          dom instanceof HTMLElement &&
          (dom.getBoundingClientRect().bottom - sheet.top) / scale > limit
        );
      });
      const first = leaves[over];
      if (!first) return false;
      if (over > 0) {
        latest.current.book.overflow({ pageId, boxId }, created, over, () => check.current());
        return true;
      }
      // Satu alinea lebih panjang dari sisa halaman: potong tepat di baris terakhir yang muat.
      const dom = created.view.nodeDOM(first.pos);
      if (first.type === 'table' || !(dom instanceof HTMLElement)) return false;
      const at = created.view.posAtCoords({
        left: dom.getBoundingClientRect().left + 2,
        top: sheet.top + (TEXT_BOTTOM - 6) * scale,
      })?.pos;
      if (at === undefined || at <= first.pos + 1 || at >= first.pos + first.size - 1) return false;
      created.view.dispatch(created.state.tr.split(at));
      return true;
    };

    const { register } = latest.current.book;
    register({ pageId, boxId }, created);
    return () => {
      register({ pageId, boxId }, null);
      created.destroy();
      editor.current = null;
    };
    // `t` ikut berubah hanya saat bahasa diganti; editornya memang harus dibuat ulang.
  }, [pageId, boxId, isMain, t]);

  // Isi berubah dari luar: Urungkan, perangkat lain, atau tulisan dari halaman sebelumnya.
  useEffect(() => {
    const e = editor.current;
    if (!e || box.doc === own.current) return;
    own.current = box.doc;
    const next = box.doc ?? EMPTY_DOC;
    if (JSON.stringify(e.getJSON()) === JSON.stringify(next)) return;
    const { from } = e.state.selection;
    const focused = e.isFocused;
    e.commands.setContent(next, { emitUpdate: false });
    if (focused) e.commands.setTextSelection(Math.min(from, e.state.doc.content.size));
  }, [box.doc, t]);

  useEffect(() => {
    editor.current?.setEditable(editable, false);
  }, [editable, t]);

  const caret = active ? book.active?.caret : undefined;
  useEffect(() => {
    const e = editor.current;
    if (!e || caret === undefined) return;
    placeCaret(e, caret);
  }, [caret]);

  const { flowed } = book;
  const mustFlow = isMain && book.flowing.has(pageId);
  useEffect(() => {
    if (!mustFlow) return;
    const frame = requestAnimationFrame(() => {
      flowed(pageId);
      check.current();
    });
    return () => cancelAnimationFrame(frame);
  }, [mustFlow, flowed, pageId, box.doc]);

  /** Di layar sentuh kotaknya baru bisa diketik setelah diketuk, supaya tahan dan geser tidak bentrok. */
  function onClick(event: MouseEvent) {
    const e = editor.current;
    if (!e || !canWrite || editable || book.pen !== null) return;
    if ((event.target as HTMLElement).closest('.nb-formula, a, label, input')) return;
    const pos = e.view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
    book.activate({ pageId, boxId, caret: pos === undefined ? 'end' : { pos } });
  }
  /** Kotak centang langsung berfungsi walau tulisannya belum dibuka untuk diketik. */
  function onPointerDown(event: PointerEvent) {
    if (canWrite && !editable && (event.target as HTMLElement).closest('label'))
      editor.current?.setEditable(true, false);
  }

  const empty = isEmptyDoc(box.doc);
  return (
    <div
      onClick={onClick}
      onPointerDown={onPointerDown}
      className={cn(
        'nb-text',
        !editable && canWrite && 'select-none',
        box.color === 'sky' && 'text-sky',
      )}
    >
      {empty && canWrite ? (
        <span aria-hidden="true" className="pointer-events-none absolute text-muted-foreground">
          {t('notebooks.writeHere')}
        </span>
      ) : null}
      <div ref={host} />
    </div>
  );
}
