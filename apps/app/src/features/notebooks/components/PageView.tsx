import {
  docText,
  FIRST_LINE,
  LINE,
  MAIN_BOX,
  MARGIN_X,
  newTextFrame,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  readBox,
  TEXT_X,
  type BoxOf,
  type KnownBox,
  type Rect,
} from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import { ImageOff, Shapes } from 'lucide-react';
import { useMemo, useState, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { FrameCover, frameLink } from '@/features/workspace';
import { freshId } from '../lib/actions';
import { useBook, useBoxes } from '../lib/book-context';
import type { BoxContent, PageRow } from '../lib/book-session';
import { useNotebookImage } from '../lib/images';
import { mainFrame } from '../lib/templates';
import { BoxFrame, type FrameChange } from './BoxFrame';
import { InkLayer } from './InkLayer';
import { TextBox } from './TextBox';

const RULES = Array.from(
  { length: Math.floor((PAGE_HEIGHT - FIRST_LINE) / LINE) + 1 },
  (_, i) => `M0 ${FIRST_LINE + i * LINE}H${PAGE_WIDTH}`,
).join('');

type PlacedBox = Exclude<KnownBox, { kind: 'ink' }>;

/** Satu lembar buku. Isinya selalu 716 × 1099 satuan; `scale` hanya memperbesarnya. */
export function PageView({
  page,
  number,
  date,
}: {
  page: PageRow;
  number: number;
  /** Hanya ditulis bila harinya berbeda dari halaman sebelumnya. */
  date: string | null;
}) {
  const { t } = useTranslation();
  const book = useBook();
  const { session, canWrite, scale } = book;
  const boxes = useBoxes(session, page);
  const { placed, strokes } = useMemo(() => {
    const known = Object.values(boxes).flatMap((b) => readBox(b) ?? []);
    return {
      placed: known.filter((b): b is PlacedBox => b.kind !== 'ink'),
      strokes: known.filter((b): b is BoxOf<'ink'> => b.kind === 'ink'),
    };
  }, [boxes]);

  const draft =
    book.draft?.pageId === page.id && !placed.some((b) => b.id === book.draft?.id)
      ? book.draft
      : null;
  const main = placed.find((b) => b.id === MAIN_BOX);
  const texts: (PlacedBox | { id: string; kind: 'text'; x: number; y: number; w: number })[] = [
    ...(main || !canWrite ? [] : [{ id: MAIN_BOX, kind: 'text' as const, ...mainFrame }]),
    ...placed,
    ...(draft ? [{ id: draft.id, kind: 'text' as const, x: draft.x, y: draft.y, w: draft.w }] : []),
  ];
  // Urutan tetap supaya editor tidak dipasang ulang saat kotak lain ditambah atau dihapus.
  texts.sort((a, b) => (a.id < b.id ? -1 : 1));

  function onClick(e: MouseEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget || !canWrite || book.pen !== null) return;
    if (book.selected) {
      book.select(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const frame = newTextFrame((e.clientX - rect.left) / scale, (e.clientY - rect.top) / scale);
    if (frame.x === TEXT_X && writeInMain(e.currentTarget, frame.y)) return;
    const id = freshId();
    book.setDraft({ pageId: page.id, id, ...frame });
    book.activate({ pageId: page.id, boxId: id, caret: 'end' });
  }

  /**
   * Ketukan di lajur kiri melanjutkan tulisan utama. Bila barisnya lebih bawah, jaraknya diisi baris
   * kosong seperti di buku, supaya tulisan utama tidak pernah menimpa kotak lain.
   */
  function writeInMain(sheet: HTMLElement, y: number): boolean {
    const ref = { pageId: page.id, boxId: MAIN_BOX };
    const editor = book.editorOf(ref);
    const element = sheet.querySelector<HTMLElement>(`[data-box="${MAIN_BOX}"]`);
    if (!editor || !element || element.offsetLeft > TEXT_X + 50) return false;
    const bottom = element.offsetTop + element.offsetHeight;
    const blocked = texts.some(
      (b) => b.id !== MAIN_BOX && b.x < TEXT_X + 50 && b.y >= bottom - LINE && b.y <= y,
    );
    if (blocked) return false;
    const missing = Math.round((y - bottom) / LINE) + 1;
    if (missing > 0) {
      editor.commands.insertContentAt(
        editor.state.doc.content.size,
        Array.from({ length: missing }, () => ({ type: 'paragraph' })),
      );
    }
    book.activate({ ...ref, caret: 'end' });
    return true;
  }

  const put = (id: string, box: BoxContent | null) => {
    if (!session.change([{ pageId: page.id, id, box }])) book.full();
  };

  return (
    <section
      aria-label={t('notebooks.pageLabel', { number })}
      data-page={page.id}
      className="nb-page relative shrink-0 overflow-hidden rounded-md border bg-card"
      style={{ width: PAGE_WIDTH * scale, height: PAGE_HEIGHT * scale }}
    >
      <div className="nb-sheet" style={{ transform: `scale(${scale})` }} onClick={onClick}>
        <svg className="nb-lines" width={PAGE_WIDTH} height={PAGE_HEIGHT} aria-hidden="true">
          <path d={RULES} />
          <path d={`M${MARGIN_X} 0V${PAGE_HEIGHT}`} />
        </svg>
        {date ? (
          <p
            className="pointer-events-none absolute text-[0.72em] leading-none text-muted-foreground"
            style={{ left: TEXT_X, top: 22 }}
          >
            {date}
          </p>
        ) : null}
        <PageTitle page={page} number={number} />
        {texts.map((box) => {
          const others: Rect[] = texts
            .filter((o) => o.id !== box.id)
            .map((o) => ({ x: o.x, y: o.y, w: o.w, h: LINE }));
          const stored = 'doc' in box || box.kind !== 'text' ? box : null;
          return (
            <BoxFrame
              key={box.id}
              pageId={page.id}
              box={box}
              others={others}
              onFrame={(frame: FrameChange) => {
                if (stored) put(box.id, withText(stored, frame));
                else if (draft?.id === box.id) book.setDraft({ ...draft, ...frame });
              }}
              onDuplicate={() => {
                if (!stored) return;
                const id = freshId();
                put(id, { ...withText(stored, { x: box.x, y: box.y + LINE, w: box.w }), id });
                book.select({ pageId: page.id, boxId: id });
              }}
              onColor={
                stored?.kind === 'text'
                  ? () =>
                      put(box.id, {
                        ...withText(stored, stored),
                        color: stored.color === 'sky' ? 'ink' : 'sky',
                      })
                  : undefined
              }
              onRemove={() => {
                if (stored) put(box.id, null);
                book.select(null);
              }}
              openHref={box.kind === 'board' ? frameLink(box.whiteboardId) : undefined}
            >
              {box.kind === 'text' ? (
                <TextBox pageId={page.id} box={box} stored={stored !== null} />
              ) : box.kind === 'image' ? (
                <PageImage notebookId={page.notebook_id} path={box.path} />
              ) : (
                <div className="relative flex size-full items-center justify-center overflow-hidden rounded-md border bg-card text-muted-foreground">
                  <Shapes
                    aria-label={t('focus.shelf.board')}
                    className="size-6"
                    strokeWidth={1.5}
                  />
                  {box.frameId ? (
                    <div className="absolute inset-0">
                      <FrameCover frameId={box.frameId} size="page" />
                    </div>
                  ) : null}
                </div>
              )}
            </BoxFrame>
          );
        })}
        <InkLayer pageId={page.id} strokes={strokes} />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 bottom-1 text-[0.72em] text-muted-foreground"
        >
          {number}
        </span>
      </div>
    </section>
  );
}

/** Teks untuk Cari disimpan di kotaknya, jadi harus ikut setiap kali kotaknya ditulis ulang. */
function withText(box: PlacedBox, frame: FrameChange): BoxContent {
  const { x, y, w, h } = frame;
  if (box.kind !== 'text') return { ...box, x, y, w, h: h ?? box.h };
  return { ...box, x, y, w, text: docText(box.doc) };
}

function PageTitle({ page, number }: { page: PageRow; number: number }) {
  const { t } = useTranslation();
  const { canWrite, session, pen } = useBook();
  const [typed, setTyped] = useState<string | null>(null);
  const style = { left: TEXT_X, top: FIRST_LINE, width: PAGE_WIDTH - TEXT_X - 20 };
  const look = 'absolute h-7 truncate text-[1.33em] font-semibold tracking-tight';
  if (!canWrite) {
    return page.title ? (
      <h2 className={look} style={style}>
        {page.title}
      </h2>
    ) : null;
  }
  return (
    <input
      value={typed ?? page.title ?? ''}
      maxLength={120}
      readOnly={pen !== null}
      aria-label={t('notebooks.titleOf', { number })}
      placeholder={t('notebooks.pageTitle')}
      style={style}
      className={cn(
        look,
        'bg-transparent outline-none placeholder:font-normal placeholder:text-muted-foreground/60',
      )}
      onChange={(e) => {
        setTyped(e.target.value);
        session.patch(page.id, { title: e.target.value.trim() || null });
      }}
      onBlur={() => {
        // Tunggu tersimpan dulu, supaya judul lama tidak sempat berkedip.
        void session.flush().then(() => setTyped(null));
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur();
      }}
    />
  );
}

function PageImage({ notebookId, path }: { notebookId: string; path: string }) {
  const { t } = useTranslation();
  const url = useNotebookImage(notebookId, path);
  if (url)
    return (
      <img
        src={url}
        alt={t('notebooks.image')}
        draggable={false}
        className="size-full rounded-sm"
      />
    );
  return (
    <span className="flex size-full items-center justify-center gap-2 rounded-sm bg-muted p-2 text-center text-[0.72em] text-muted-foreground">
      {url === null ? (
        <>
          <ImageOff aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
          {t('notebooks.imageOffline')}
        </>
      ) : null}
    </span>
  );
}
