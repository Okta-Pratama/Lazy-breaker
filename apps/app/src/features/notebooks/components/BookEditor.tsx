import {
  can,
  docText,
  isBlankDoc,
  joinDocs,
  LINE,
  MAIN_BOX,
  MAIN_Y,
  moveItem,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  readBox,
  splitDoc,
  TEXT_BOTTOM,
  TEXT_X,
  toLocalDay,
  type DocNode,
} from '@lazy-breaker/core';
import type { Repository } from '@lazy-breaker/db';
import {
  Button,
  cn,
  ConfirmDialog,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@lazy-breaker/ui';
import type { Editor } from '@tiptap/core';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  FilePlus2,
  FileText,
  List,
  Pencil,
  Plus,
  Share2,
} from 'lucide-react';
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { flushSync } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useProfile, useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { formatDay } from '@/features/schedule';
import { booksHome, type MySpace } from '@/features/spaces';
import { FormulaSheet, FramePicker, type FormulaSheetMode } from '@/features/workspace';
import { useBackTo } from '@/shared/use-back-to';
import { useDocumentTitle } from '@/shared/use-document-title';
import { useMediaQuery } from '@/shared/use-media-query';
import { useOnline } from '@/shared/use-online';
import { useUndoable } from '@/shared/use-undoable';
import '../notebooks.css';
import { addPage, freshId } from '../lib/actions';
import {
  BookContext,
  sameBox,
  type ActiveBox,
  type Book,
  type BoxRef,
  type Draft,
  type PenTool,
} from '../lib/book-context';
import { BookSession, CONTINUE, type PageRow } from '../lib/book-session';
import { useBoards, type NotebookRow } from '../lib/hooks';
import { keepImage, shrinkImage } from '../lib/images';
import { caretFrom } from '../lib/leaves';
import { pageRescue } from '../lib/page-rescue';
import { mainFrame, starterBoxes } from '../lib/templates';
import {
  measureTextScale,
  useElementSize,
  usePageZoom,
  useVisibleArea,
} from '../lib/use-page-zoom';
import { BookToolbar } from './BookToolbar';
import { NotebookSheet } from './NotebookSheet';
import { PageList } from './PageList';
import { PageSheet } from './PageSheet';
import { PageView } from './PageView';
import { PrintBook } from './PrintBook';
import { ShareSheet } from './ShareSheet';

const GAP = 12;
/** Halaman di sekitar yang sedang dibaca; sisanya hanya bingkai kosong supaya buku tebal tetap ringan. */
const NEAR = 2;
/** Dua halaman berdampingan hanya bila tulisannya tetap sebesar ini; selain itu satu halaman besar. */
const MIN_SPREAD_SCALE = 0.85;
/** Ukuran asli: lebih banyak garis yang terlihat, dan tebal garisnya rata. */
const MAX_SCALE = 1;
/** Folio selebar layar HP tulisannya kecil, jadi saat menulis halamannya dibesarkan sampai sini. */
const WRITING_SCALE = 0.7;
const boxKey = (box: BoxRef) => `${box.pageId}/${box.boxId}`;

export function BookEditor({
  book: row,
  pages,
  space,
  device,
  repo,
  openPage,
  openToday,
}: {
  book: NotebookRow;
  pages: PageRow[];
  space: MySpace;
  device: string;
  repo: Repository<'notebook_pages'>;
  openPage: string | null;
  /** Dari "Buka catatan": halaman bertanggal hari ini, dibuat bila belum ada. */
  openToday: boolean;
}) {
  const { t, i18n } = useTranslation();
  const { db, session: account } = useData();
  const userId = account?.userId;
  const platform = usePlatform();
  const online = useOnline();
  const notebooks = useRepository('notebooks');
  const timeZone = useProfile()?.timezone;
  const undoable = useUndoable();
  const backTo = useBackTo(booksHome(space.kind === 'team' ? space.space.id : null));
  useDocumentTitle(row.title);
  const wide = useMediaQuery('(min-width: 1024px)');
  const touch = useMediaQuery('(pointer: coarse)');
  const canWrite = can(space.role, 'edit_content', space.kind);

  const [session] = useState(() => {
    const rescue = userId ? pageRescue(userId) : undefined;
    const created = new BookSession(db, repo, device, Date.now, rescue);
    created.receive(pages);
    return created;
  });
  useEffect(() => session.receive(pages), [session, pages]);
  useEffect(() => {
    const keep = () => session.keep();
    const hidden = () => {
      if (document.visibilityState === 'hidden') keep();
    };
    window.addEventListener('pagehide', keep);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('pagehide', keep);
      document.removeEventListener('visibilitychange', hidden);
      void session.flush();
    };
  }, [session]);
  const status = useSyncExternalStore(session.subscribe, session.status);
  const canUndo = useSyncExternalStore(session.subscribe, session.canUndo);

  // ---------- halaman yang tampil ----------
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      pages.findIndex((p) => p.id === openPage),
    ),
  );
  const at = Math.min(index, pages.length - 1);
  const current = pages[at];
  const scroller = useRef<HTMLDivElement>(null);
  const size = useElementSize(scroller);
  const pairScale = (size.width - 96) / (PAGE_WIDTH * 2 + 2);
  const pair = wide && pairScale >= MIN_SPREAD_SCALE;
  const perView = pair ? 2 : 1;
  const spread = at - (at % perView);
  const shown = new Set(pages.slice(spread, spread + perView).map((p) => p.id));
  const { zoom, zoomTo } = usePageZoom(scroller);
  const area = useVisibleArea();
  const [textScale] = useState(measureTextScale);
  // Belum terukur (atau di tes): anggap ukuran aslinya.
  const fit = !size.width
    ? 1
    : pair
      ? Math.min(pairScale, Math.max(MIN_SPREAD_SCALE, (size.height - 24) / PAGE_HEIGHT))
      : Math.min(MAX_SCALE, (size.width - (wide ? 48 : 16)) / PAGE_WIDTH);
  const scale = fit * zoom;
  const step = PAGE_HEIGHT * scale + GAP;

  /** Halaman tujuan yang belum ada di daftar (baru dibuat) dibuka begitu muncul. */
  const [target, setTarget] = useState<string | null>(openPage);
  const goTo = useCallback((pageId: string) => setTarget(pageId), []);
  const targetIndex = target === null ? -1 : pages.findIndex((p) => p.id === target);
  if (target !== null && targetIndex >= 0 && targetIndex !== index) setIndex(targetIndex);
  useEffect(() => {
    if (targetIndex < 0 || (!pair && !size.width)) return;
    if (!pair) scroller.current?.scrollTo({ top: targetIndex * step, behavior: 'instant' });
    // Penanda sudah dipakai; menggulir sesudahnya tidak boleh ditarik balik.
    queueMicrotask(() => setTarget(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hanya saat tujuannya berubah, bukan saat diperbesar
  }, [targetIndex, pair, size.width > 0]);
  useEffect(() => {
    if (!size.width) return;
    // Buku terbuka bisa lebih tinggi dari layar: halaman berikutnya dibaca dari atas.
    scroller.current?.scrollTo({ top: pair ? 0 : at * step, behavior: 'instant' });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- saat digulir, `at` berubah karena gulirannya sendiri
  }, [pair, pair && spread]);

  function onScroll() {
    const el = scroller.current;
    if (pair || !el || target !== null) return;
    setIndex(Math.max(0, Math.floor((el.scrollTop + el.clientHeight / 3) / step)));
  }

  const days = pages.map((p) =>
    timeZone ? toLocalDay(p.created_at, timeZone) : p.created_at.slice(0, 10),
  );
  const dateOf = (i: number) => {
    const day = days[i];
    return day && day !== days[i - 1] ? formatDay(day, i18n.language) : null;
  };

  // ---------- menulis ----------
  const editors = useRef(new Map<string, Editor>());
  const [editor, setEditor] = useState<Editor | null>(null);
  const [active, setActive] = useState<ActiveBox | null>(null);
  const [selected, setSelected] = useState<BoxRef | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [pen, setPenTool] = useState<PenTool | null>(null);
  const [flowing, setFlowing] = useState<ReadonlySet<string>>(new Set());
  const [notice, setNotice] = useState<'full' | 'image' | null>(null);
  const [formula, setFormula] = useState<
    (FormulaSheetMode & { box: BoxRef; pos: number | null }) | null
  >(null);

  const order = useRef(pages);
  const live = useRef({ active });
  useEffect(() => {
    order.current = pages;
    live.current = { active };
  });

  /** Kotak yang ditinggalkan tanpa isi tidak disimpan. */
  const leave = useCallback(
    (box: BoxRef | null) => {
      if (!box) return;
      const known = readBox(
        session.boxes(box.pageId)[box.boxId] ?? { id: '', v: {}, deleted: true },
      );
      if (known?.kind === 'text' && isBlankDoc(known.doc))
        session.change([{ pageId: box.pageId, id: box.boxId, box: null }]);
    },
    [session],
  );
  const activate = useCallback(
    (next: ActiveBox | null) => {
      const previous = live.current.active;
      if (previous && !(next && sameBox(previous, next))) {
        leave(previous);
        setDraft((d) => (d && d.id === previous.boxId ? null : d));
      }
      live.current = { active: next };
      setActive(next);
      setEditor(next ? (editors.current.get(boxKey(next)) ?? null) : null);
      if (next) setSelected(null);
    },
    [leave, setActive, setDraft, setEditor, setSelected],
  );
  const select = useCallback(
    (box: BoxRef | null) => {
      if (box) {
        const element = document.activeElement;
        if (element instanceof HTMLElement) element.blur();
        activate(null);
      }
      setSelected(box);
    },
    [activate, setSelected],
  );
  // Huruf folio di layar HP terlalu kecil untuk diketik; selesai menulis, halamannya utuh lagi.
  const writing = active !== null;
  const fitNow = useRef(fit);
  useEffect(() => {
    fitNow.current = fit;
  });
  useEffect(() => {
    if (!writing || fitNow.current >= WRITING_SCALE) return;
    zoomTo(WRITING_SCALE / fitNow.current);
    return () => zoomTo(1);
  }, [writing, zoomTo]);
  const setPen = (tool: PenTool | null) => {
    if (tool) select(null);
    if (tool) activate(null);
    setPenTool(tool);
  };

  const waiting = useRef<{ pageId: string | null; rechecks: Map<string, () => void> } | null>(null);
  const register = useCallback((box: BoxRef, created: Editor | null) => {
    if (created) editors.current.set(boxKey(box), created);
    else editors.current.delete(boxKey(box));
    const pending = waiting.current;
    if (created && box.boxId === MAIN_BOX && pending?.pageId === box.pageId) {
      waiting.current = null;
      queueMicrotask(() => pending.rechecks.forEach((recheck) => recheck()));
    }
    const now = live.current.active;
    if (now && sameBox(now, box)) setEditor(created);
  }, []);
  const editorOf = useCallback((box: BoxRef) => editors.current.get(boxKey(box)), []);

  const insertPage = useCallback(
    async (afterIndex: number, blank: boolean) => {
      const list = order.current;
      const created = await addPage(
        repo,
        row,
        list[afterIndex] ?? null,
        list[afterIndex + 1] ?? null,
        blank ? {} : starterBoxes(row.template, false, device, t),
      );
      session.receive([created]);
      order.current = [...list.slice(0, afterIndex + 1), created, ...list.slice(afterIndex + 1)];
      return created;
    },
    [device, repo, row, session, t],
  );

  const overflow = useCallback(
    (from: BoxRef, source: Editor, leaf: number, recheck: () => void) => {
      const i = order.current.findIndex((p) => p.id === from.pageId);
      if (i < 0) return;
      const pending = waiting.current;
      if (pending) {
        pending.rechecks.set(from.pageId, recheck);
        return;
      }
      const next = order.current[i + 1];
      const show = (pageId: string) => setFlowing((prev) => new Set([...prev, pageId]));
      // Halaman tujuannya harus siap dulu. Sementara itu pengguna bisa terus mengetik di sini, jadi
      // tulisannya diukur ulang sesudahnya.
      if (!next || !editors.current.has(boxKey({ pageId: next.id, boxId: MAIN_BOX }))) {
        const wait = { pageId: next?.id ?? null, rechecks: new Map([[from.pageId, recheck]]) };
        waiting.current = wait;
        if (next) show(next.id);
        else
          insertPage(i, true).then(
            (created) => {
              wait.pageId = created.id;
              show(created.id);
            },
            (error: unknown) => {
              console.error('Halaman lanjutan gagal dibuat', error);
              waiting.current = null;
            },
          );
        return;
      }
      const box = readBox(
        session.boxes(from.pageId)[from.boxId] ?? { id: '', v: {}, deleted: true },
      );
      if (box?.kind !== 'text') return;
      const [keep, moved] = splitDoc(source.getJSON() as DocNode, leaf);
      if (!keep || !moved) return;
      const caret = source.isFocused ? caretFrom(source, leaf) : null;
      const main = session.boxes(next.id)[MAIN_BOX];
      const known = main ? readBox(main) : null;
      const below = known?.kind === 'text' ? known : null;
      const doc = joinDocs(moved, below?.doc);
      // Kedua halaman dan kursornya berganti sebelum huruf berikutnya diketik; kalau tidak, huruf
      // itu masih masuk ke halaman lama dan tulisannya teracak.
      flushSync(() => {
        const saved = session.change(
          [
            { ...from, id: from.boxId, box: { ...box, doc: keep, text: docText(keep) } },
            {
              pageId: next.id,
              id: MAIN_BOX,
              box: { kind: 'text', ...mainFrame, ...below, id: MAIN_BOX, doc, text: docText(doc) },
            },
          ],
          CONTINUE,
        );
        if (!saved) {
          setNotice('full');
          return;
        }
        show(next.id);
        if (caret) {
          goTo(next.id);
          activate({ pageId: next.id, boxId: MAIN_BOX, caret });
        }
      });
    },
    [activate, goTo, insertPage, session, setFlowing, setNotice],
  );
  const flowed = useCallback(
    (pageId: string) =>
      setFlowing((prev) => {
        if (!prev.has(pageId)) return prev;
        const next = new Set(prev);
        next.delete(pageId);
        return next;
      }),
    [],
  );

  const openFormula = useCallback(
    (box: BoxRef, _editor: Editor, pos: number, latex: string) => {
      setFormula({ kind: 'edit', id: '', latex, box, pos });
    },
    [setFormula],
  );
  const full = useCallback(() => setNotice('full'), []);

  const value = useMemo<Book>(
    () => ({
      session,
      canWrite,
      touch,
      scale,
      active,
      activate,
      selected,
      select,
      draft,
      setDraft,
      pen,
      flowing,
      flowed,
      overflow,
      register,
      editorOf,
      openFormula,
      full,
    }),
    [
      session,
      canWrite,
      touch,
      scale,
      active,
      activate,
      selected,
      select,
      draft,
      pen,
      flowing,
      flowed,
      overflow,
      register,
      editorOf,
      openFormula,
      full,
    ],
  );

  /** Tanpa kotak yang sedang ditulis, alat berlaku di tulisan utama halaman ini. */
  function currentBox(): { ref: BoxRef; editor: Editor } | null {
    if (active && editor && !editor.isDestroyed) return { ref: active, editor };
    const ref = current ? { pageId: current.id, boxId: MAIN_BOX } : null;
    const main = ref ? editors.current.get(boxKey(ref)) : undefined;
    return ref && main ? { ref, editor: main } : null;
  }
  function withEditor(run: (e: Editor) => void) {
    const box = currentBox();
    if (!box) return;
    if (!active) {
      activate({ ...box.ref, caret: 'end' });
      box.editor.commands.setTextSelection(box.editor.state.doc.content.size);
    }
    box.editor.setEditable(true, false);
    run(box.editor);
  }

  const undo = () => {
    const pageId = session.undo();
    if (pageId && !shown.has(pageId)) goTo(pageId);
  };
  const history = useRef({ undo, redo: undo });
  useEffect(() => {
    history.current = {
      undo,
      redo: () => {
        const pageId = session.redo();
        if (pageId && !shown.has(pageId)) goTo(pageId);
      },
    };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key !== 'z' && key !== 'y') return;
      // Kolom judul dan formulir punya Urungkan sendiri.
      if (e.target instanceof Element && e.target.closest('input, textarea, math-field')) return;
      e.preventDefault();
      e.stopPropagation();
      if (key === 'y' || e.shiftKey) history.current.redo();
      else history.current.undo();
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  }, []);

  /**
   * Letakkan gambar atau papan di bawah tulisan utama, lalu beri baris kosong setinggi itu supaya
   * tulisan berikutnya ada di bawahnya. Bila tidak muat, masuk ke halaman berikutnya.
   */
  async function place(box: { kind: string; w: number; h: number } & Record<string, unknown>) {
    if (!current) return;
    let page = current;
    const element = document.querySelector<HTMLElement>(
      `[data-page="${page.id}"] [data-box="${MAIN_BOX}"]`,
    );
    const known = readBox(session.boxes(page.id)[MAIN_BOX] ?? { id: '', v: {}, deleted: true });
    const empty = known?.kind !== 'text' || isBlankDoc(known.doc);
    let y = element && !empty ? element.offsetTop + element.offsetHeight : MAIN_Y;
    if (y + box.h > TEXT_BOTTOM && !empty) {
      page = await insertPage(at, true);
      y = MAIN_Y;
    }
    const id = freshId();
    const lines = Math.ceil((y - MAIN_Y + box.h) / LINE);
    const doc = page.id === current.id && known?.kind === 'text' ? known.doc : { type: 'doc' };
    const used = page.id === current.id && element && !empty ? element.offsetHeight / LINE : 0;
    const room = Math.floor((TEXT_BOTTOM - MAIN_Y) / LINE);
    const blanks = Math.max(0, Math.min(lines + 1, room) - Math.round(used));
    const padded: DocNode = {
      ...doc,
      content: [
        ...(empty ? [] : (doc.content ?? [])),
        ...Array.from({ length: blanks }, () => ({ type: 'paragraph' })),
      ],
    };
    const saved = session.change([
      { pageId: page.id, id, box: { ...box, id, x: TEXT_X, y } },
      ...(blanks > 0
        ? [
            {
              pageId: page.id,
              id: MAIN_BOX,
              box: {
                ...mainFrame,
                ...(page.id === current.id && known?.kind === 'text' ? known : {}),
                id: MAIN_BOX,
                kind: 'text',
                doc: padded,
                text: docText(padded),
              },
            },
          ]
        : []),
    ]);
    if (!saved) {
      setNotice('full');
      return;
    }
    goTo(page.id);
    select({ pageId: page.id, boxId: id });
  }

  const imageInput = useRef<HTMLInputElement>(null);
  async function addImage(file: File | undefined) {
    if (!file) return;
    setNotice(null);
    try {
      const { blob, width, height } = await shrinkImage(file);
      const w = Math.min(400, width);
      // Gambar yang sangat tegak dikecilkan supaya tetap muat di satu halaman.
      const h = Math.min((w * height) / width, 480);
      await place({
        kind: 'image',
        path: await keepImage(db, row, blob),
        w: Math.round((h * width) / height),
        h: Math.round(h),
      });
    } catch (error) {
      console.error('Gambar tidak bisa dipasang', error);
      setNotice('image');
    }
  }

  // ---------- halaman hari ini ----------
  const todayDone = useRef(!openToday);
  useEffect(() => {
    if (todayDone.current || !timeZone) return;
    todayDone.current = true;
    const today = toLocalDay(new Date(), timeZone);
    const existing = pages.findLast((p) => toLocalDay(p.created_at, timeZone) === today);
    const last = pages.at(-1);
    if (existing || !canWrite) {
      const id = (existing ?? last)?.id;
      if (id) queueMicrotask(() => goTo(id));
      return;
    }
    void insertPage(pages.length - 1, false).then((created) => goTo(created.id));
  }, [canWrite, goTo, insertPage, pages, timeZone]);

  // ---------- lembar dan menu ----------
  const [sheet, setSheet] = useState<'pages' | 'arrange' | 'edit' | 'share' | 'board' | null>(null);
  const [removing, setRemoving] = useState(false);
  const [printing, setPrinting] = useState(false);
  const boards = useBoards(row.space_id, sheet === 'board');
  const newPage = () => {
    setSheet(null);
    void insertPage(at, false).then((created) => goTo(created.id));
  };
  const print = () => {
    setSheet(null);
    activate(null);
    setSelected(null);
    void session.flush().then(() => setPrinting(true));
  };

  const saveText =
    status === 'failed'
      ? t('notebooks.saveFailed')
      : status === 'saving'
        ? t('notebooks.saving')
        : online
          ? t('notebooks.saved')
          : t('notebooks.savedHere');

  const tools = canWrite ? (
    <BookToolbar
      editor={editor}
      withEditor={withEditor}
      pen={pen}
      setPen={setPen}
      canUndo={canUndo}
      onUndo={undo}
      onFormula={() => {
        const box = currentBox();
        if (box) setFormula({ kind: 'insert', box: box.ref, pos: null });
      }}
      onImage={() => imageInput.current?.click()}
      onBoard={() => setSheet('board')}
      className="max-lg:justify-between lg:gap-1"
    />
  ) : null;

  const menu = (
    <Menu>
      <MenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t('notebooks.more')}>
          <Ellipsis aria-hidden="true" strokeWidth={1.75} />
        </Button>
      </MenuTrigger>
      <MenuContent>
        {canWrite ? (
          <>
            <MenuItem onSelect={newPage}>
              <FilePlus2 aria-hidden="true" strokeWidth={1.75} />
              {t('notebooks.newPage')}
            </MenuItem>
            <MenuItem onSelect={() => setSheet('arrange')}>
              <FileText aria-hidden="true" strokeWidth={1.75} />
              {t('notebooks.arrange')}
            </MenuItem>
            <MenuItem onSelect={() => setSheet('edit')}>
              <Pencil aria-hidden="true" strokeWidth={1.75} />
              {t('notebooks.edit')}
            </MenuItem>
          </>
        ) : null}
        <MenuItem onSelect={() => setSheet('share')}>
          <Share2 aria-hidden="true" strokeWidth={1.75} />
          {t('notebooks.share')}
        </MenuItem>
      </MenuContent>
    </Menu>
  );
  const back = (
    <Button asChild variant="ghost" size="icon" className="shrink-0">
      <Link to={backTo} aria-label={t('common.back')}>
        <ArrowLeft aria-hidden="true" strokeWidth={1.75} />
      </Link>
    </Button>
  );
  const counter = t('notebooks.position', { number: at + 1, total: pages.length });

  const lastOfSpread = Math.min(spread + perView, pages.length);
  const offscreen = pages.filter(
    (p, i) => flowing.has(p.id) && (pair ? !shown.has(p.id) : Math.abs(i - at) > NEAR),
  );
  const style = {
    '--nb-text-scale': textScale,
    top: area?.top ?? 0,
    height: area?.height ?? '100dvh',
  };

  return (
    <BookContext value={value}>
      <div
        className="fixed inset-x-0 z-30 flex bg-background lg:left-[104px] lg:can-hover:left-[72px]"
        style={style}
      >
        {wide ? (
          <aside className="flex w-56 shrink-0 flex-col border-r">
            <div className="flex items-center gap-1 px-2 pt-4 pb-2">
              {back}
              <h1 className="min-w-0 truncate text-sm font-medium" title={row.title}>
                {row.title}
              </h1>
            </div>
            <div className="scroll-shadow min-h-0 flex-1 overflow-y-auto px-2 pb-6">
              <PageList
                pages={pages}
                shown={shown}
                onOpen={goTo}
                onAdd={canWrite ? newPage : undefined}
              />
            </div>
          </aside>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex shrink-0 items-center gap-1 px-1 pt-[max(0.25rem,env(safe-area-inset-top))] pb-1 lg:px-6 lg:pt-4 lg:pb-3">
            {wide ? (
              <div className="min-w-0 flex-1">{tools}</div>
            ) : (
              <>
                {back}
                <h1 className="min-w-0 flex-1 truncate text-sm font-medium">{row.title}</h1>
              </>
            )}
            <span
              role="status"
              className={cn(
                'shrink-0 px-2 text-xs text-muted-foreground',
                status === 'failed' && 'text-destructive',
                // Di HP tempatnya untuk nomor halaman; status hanya muncul saat perlu diketahui.
                !wide && status !== 'failed' && online && 'sr-only',
              )}
            >
              {canWrite ? saveText : t('notebooks.readOnly')}
            </span>
            {wide ? (
              <Button variant="outline" onClick={() => setSheet('share')}>
                {t('notebooks.share')}
              </Button>
            ) : (
              <>
                <span className="shrink-0 px-1 text-xs text-muted-foreground">{counter}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t('notebooks.pages')}
                  onClick={() => setSheet('pages')}
                >
                  <List aria-hidden="true" strokeWidth={1.75} />
                </Button>
              </>
            )}
            {menu}
          </header>
          {notice ? (
            <p
              role="alert"
              className="mx-2 mb-2 rounded-md bg-destructive/10 px-3 py-2 text-sm lg:mx-6"
            >
              {t(`notebooks.notices.${notice}`)}
            </p>
          ) : null}
          <div
            ref={scroller}
            onScroll={onScroll}
            className={cn(
              'relative min-h-0 flex-1 overflow-auto overscroll-contain',
              pair && 'flex px-12 pb-3',
            )}
          >
            {pair ? (
              <div className="m-auto flex gap-0.5">
                {pages.slice(spread, spread + 2).map((page, i) => (
                  <PageView
                    key={page.id}
                    page={page}
                    number={spread + i + 1}
                    date={dateOf(spread + i)}
                  />
                ))}
                {lastOfSpread - spread < 2 ? (
                  <EmptySide scale={scale} onAdd={canWrite ? newPage : undefined} />
                ) : null}
              </div>
            ) : (
              <div
                className="mx-auto flex flex-col pb-4"
                style={{ gap: GAP, width: PAGE_WIDTH * scale }}
              >
                {pages.map((page, i) =>
                  Math.abs(i - at) <= NEAR ? (
                    <PageView key={page.id} page={page} number={i + 1} date={dateOf(i)} />
                  ) : (
                    <div
                      key={page.id}
                      className="shrink-0 rounded-md border bg-card"
                      style={{ height: PAGE_HEIGHT * scale }}
                    />
                  ),
                )}
                {canWrite ? (
                  <Button
                    variant="ghost"
                    className="self-center text-muted-foreground"
                    onClick={newPage}
                  >
                    <Plus aria-hidden="true" strokeWidth={1.75} />
                    {t('notebooks.newPage')}
                  </Button>
                ) : null}
              </div>
            )}
            {offscreen.length > 0 ? (
              // Tulisan yang berlanjut lebih dari satu halaman harus diukur walau belum tampil.
              <div inert className="invisible absolute top-0 left-0 size-0 overflow-hidden">
                {offscreen.map((page) => (
                  <PageView key={page.id} page={page} number={0} date={null} />
                ))}
              </div>
            ) : null}
          </div>
          {wide ? (
            <footer className="flex shrink-0 items-center justify-center gap-2 pb-2 text-xs text-muted-foreground">
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('notebooks.previous')}
                disabled={spread === 0}
                onClick={() => goTo(pages[spread - perView]?.id ?? pages[0]?.id ?? '')}
              >
                <ChevronLeft aria-hidden="true" strokeWidth={1.75} />
              </Button>
              {lastOfSpread - spread === 2
                ? t('notebooks.positions', {
                    first: spread + 1,
                    second: spread + 2,
                    total: pages.length,
                  })
                : counter}
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('notebooks.next')}
                disabled={lastOfSpread >= pages.length}
                onClick={() => goTo(pages[spread + perView]?.id ?? '')}
              >
                <ChevronRight aria-hidden="true" strokeWidth={1.75} />
              </Button>
            </footer>
          ) : tools ? (
            <div className="shrink-0 border-t bg-background px-1 pb-[env(safe-area-inset-bottom)]">
              {tools}
            </div>
          ) : null}
        </div>
      </div>

      <input
        ref={imageInput}
        type="file"
        accept="image/*"
        aria-hidden="true"
        tabIndex={-1}
        className="sr-only"
        data-testid="notebook-image"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          void addImage(file);
        }}
      />
      <Suspense>
        {formula ? (
          <FormulaSheet
            mode={formula}
            onClose={() => setFormula(null)}
            onClosed={() => undefined}
            onSubmit={({ latex }) => {
              const { box, pos } = formula;
              setFormula(null);
              const e = editors.current.get(boxKey(box));
              if (!e) return;
              const node = { type: 'formula', attrs: { latex } };
              if (pos === null) {
                if (!sameBox(active, box)) e.commands.setTextSelection(e.state.doc.content.size);
                e.commands.insertContent(node);
              } else e.commands.insertContentAt({ from: pos, to: pos + 1 }, node);
              const after = e.state.selection.to;
              // Lembar mengembalikan fokus lebih dulu; kursor dipasang sesudahnya.
              requestAnimationFrame(() => activate({ ...box, caret: { pos: after } }));
            }}
          />
        ) : null}
        {sheet === 'board' && boards ? (
          boards.length > 0 ? (
            <FramePicker
              open
              boards={boards}
              initial={null}
              onClose={() => setSheet(null)}
              onPick={(pick) => {
                setSheet(null);
                void place({ kind: 'board', ...pick, w: 480, h: 280 });
              }}
            />
          ) : (
            <Sheet open onOpenChange={() => setSheet(null)}>
              <SheetContent>
                <SheetTitle>{t('notebooks.tools.board')}</SheetTitle>
                <SheetDescription>{t('notebooks.noBoards')}</SheetDescription>
              </SheetContent>
            </Sheet>
          )
        ) : null}
      </Suspense>
      <Sheet open={sheet === 'pages'} onOpenChange={() => setSheet(null)}>
        <SheetContent
          side="left"
          className="overflow-y-auto px-3 pt-[max(1.25rem,env(safe-area-inset-top))]"
        >
          <SheetTitle className="px-3">{row.title}</SheetTitle>
          <SheetDescription className="sr-only">{t('notebooks.pages')}</SheetDescription>
          <PageList
            pages={pages}
            shown={shown}
            onOpen={(id) => {
              setSheet(null);
              goTo(id);
            }}
            onAdd={canWrite ? newPage : undefined}
          />
        </SheetContent>
      </Sheet>
      <PageSheet
        page={sheet === 'arrange' ? (current ?? null) : null}
        number={at + 1}
        total={pages.length}
        onClose={() => setSheet(null)}
        onChapter={(chapter) => {
          if (current) session.patch(current.id, { chapter });
          setSheet(null);
        }}
        onMove={(by) => {
          if (!current) return;
          for (const { id, position } of moveItem(pages, current.id, at + by))
            session.patch(id, { position });
          void session.flush();
          goTo(current.id);
          setIndex(at + by);
        }}
        onRemove={() => {
          setSheet(null);
          setRemoving(true);
        }}
      />
      <NotebookSheet
        open={sheet === 'edit'}
        book={row}
        space={{ id: space.space.id, kind: space.kind }}
        onClose={() => setSheet(null)}
        onSave={async (input) => {
          await notebooks?.update(row.id, input);
          setSheet(null);
        }}
      />
      <ShareSheet
        open={sheet === 'share'}
        book={row}
        space={space}
        onClose={() => setSheet(null)}
        onPrint={print}
        beforeCopy={() => session.flush()}
      />
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={t('notebooks.removePageTitle')}
        description={t('notebooks.removePageText', { number: at + 1 })}
        confirmLabel={t('workspace.delete')}
        cancelLabel={t('workspace.cancel')}
        destructive
        onConfirm={() => {
          setRemoving(false);
          if (!current) return;
          activate(null);
          setSelected(null);
          const name = current.title ?? t('notebooks.pageLabel', { number: at + 1 });
          void session
            .flush()
            .then(() => undoable(name, ['notebook_pages'], () => repo.softDelete(current.id)));
        }}
      />
      {printing ? (
        <PrintBook
          pages={pages}
          dateOf={dateOf}
          onReady={() => {
            platform.print
              .print(row.title)
              .catch((error: unknown) => console.error('Buku tidak bisa dicetak', error))
              // Android menggambar halamannya sesudah dialog terbuka, jadi di sana dibiarkan sampai
              // bukunya dicetak lagi atau ditutup.
              .finally(() => (platform.kind === 'android' ? undefined : setPrinting(false)));
          }}
        />
      ) : null}
    </BookContext>
  );
}

function EmptySide({ scale, onAdd }: { scale: number; onAdd?: () => void }) {
  const { t } = useTranslation();
  return (
    <div
      className="flex items-center justify-center rounded-md border border-dashed"
      style={{ width: PAGE_WIDTH * scale, height: PAGE_HEIGHT * scale }}
    >
      {onAdd ? (
        <Button variant="ghost" className="text-muted-foreground" onClick={onAdd}>
          <Plus aria-hidden="true" strokeWidth={1.75} />
          {t('notebooks.newPage')}
        </Button>
      ) : null}
    </div>
  );
}
