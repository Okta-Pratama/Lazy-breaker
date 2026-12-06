import 'react-pdf/dist/Page/TextLayer.css';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import {
  advanceBookmark,
  denormalizeRects,
  finishState,
  formatLocation,
  locationPage,
  normalizeRects,
  parseLocation,
  pdfProgress,
  type HighlightRect,
  type RowOf,
} from '@lazy-breaker/core';
import { Button, ConfirmDialog, EmptyState } from '@lazy-breaker/ui';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowLeft, FileWarning, Loader2, Lock } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Document, Page } from 'react-pdf';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { currentDeviceId } from '@/app/data/device';
import { useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { useUiSettings } from '../lib/hooks';
import { pdfDocumentOptions } from '../lib/pdfjs';
import {
  saveProgress,
  setFinished,
  writeOwnPosition,
  type ResumeOffer,
} from '../lib/progress-store';
import { useReadingSession } from '../lib/use-reading-session';
import { HIGHLIGHT_COLORS } from '../lib/highlight-colors';
import { NotesPanel } from './NotesPanel';
import { OutlinePanel } from './OutlinePanel';
import { ReaderToolbar } from './ReaderToolbar';
import { SearchPanel } from './SearchPanel';
import { SelectionPopup } from './SelectionPopup';
import { useAutoHide, useFullscreen } from '../lib/use-reader-chrome';

export interface PdfReaderProps {
  book: RowOf<'books'>;
  file: Blob;
  annotations: RowOf<'book_annotations'>[];
  progress: RowOf<'reading_progress'> | null;
  startPage: number;
  offer: ResumeOffer | null;
}

interface PageSize {
  width: number;
  height: number;
}

interface PendingSelection {
  page: number;
  rects: HighlightRect[];
  text: string;
  anchor: { x: number; y: number };
}

interface PageHighlight {
  id: string;
  color: string;
  rects: HighlightRect[];
}

type Panel = 'notes' | 'outline' | 'search' | null;

const GAP = 12;
const SIDE_PADDING = 16;
/** Lebar maksimum "pas lebar" di layar lebar, supaya baris teks tidak terlalu panjang. */
const MAX_FIT_WIDTH = 960;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const SAVE_DELAY_MS = 5000;
const ACTIVITY_THROTTLE_MS = 5000;
const MAX_EXCERPT = 2000;

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

function CenteredLoading() {
  const { t } = useTranslation();
  return (
    <div role="status" className="flex min-h-dvh flex-col items-center justify-center gap-3">
      <Loader2 aria-hidden="true" className="size-8 animate-spin text-primary" />
      <span className="text-sm text-muted-foreground">{t('books.reader.loading')}</span>
    </div>
  );
}

function PdfError() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center gap-2 border-b px-2 py-1 pt-[max(0.25rem,env(safe-area-inset-top))]">
        <Button asChild variant="ghost" size="icon">
          <Link to="/books" aria-label={t('common.back')}>
            <ArrowLeft aria-hidden="true" strokeWidth={1.75} />
          </Link>
        </Button>
        <h1 className="sr-only">{t('books.readerTitle')}</h1>
      </header>
      <div className="flex flex-1 items-center justify-center">
        <EmptyState icon={FileWarning} title={t('books.reader.errors.pdf')} />
      </div>
    </div>
  );
}

/**
 * Reader PDF (07 §3): halaman bergulir vertikal yang divirtualisasi (hanya ±5 halaman di DOM),
 * zoom pas-lebar, highlight 4 warna, bookmark maju otomatis, catatan, daftar isi, cari,
 * dan Sesi Membaca otomatis. Dimuat lazy oleh ReaderPage karena pdf.js berat.
 */
export default function PdfReader(props: PdfReaderProps) {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  // Tautan internal PDF (daftar isi, link di halaman) memakai goTo milik view yang sudah siap.
  const goToRef = useRef<(page: number) => void>(() => undefined);

  return (
    <Document
      file={props.file}
      options={pdfDocumentOptions}
      onLoadSuccess={setPdf}
      loading={<CenteredLoading />}
      error={<PdfError />}
      externalLinkTarget="_blank"
      externalLinkRel="noopener noreferrer nofollow"
      onItemClick={({ pageNumber }) => goToRef.current(pageNumber)}
    >
      {pdf ? <ReaderView {...props} pdf={pdf} goToRef={goToRef} /> : null}
    </Document>
  );
}

function ReaderView({
  pdf,
  book,
  annotations,
  progress,
  startPage,
  offer,
  goToRef,
}: PdfReaderProps & {
  pdf: PDFDocumentProxy;
  goToRef: RefObject<(page: number) => void>;
}) {
  const { t } = useTranslation();
  const { db, session } = useData();
  const platform = usePlatform();
  const progressRepo = useRepository('reading_progress');
  const annotationRepo = useRepository('book_annotations');
  const booksRepo = useRepository('books');
  const { ui } = useUiSettings();
  const numPages = pdf.numPages;

  const scrollRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(() => clamp(startPage, 1, numPages));
  const [zoom, setZoom] = useState(1);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [base, setBase] = useState<PageSize | null>(null);
  const [sizes, setSizes] = useState<ReadonlyMap<number, PageSize>>(new Map());
  const [zen, setZen] = useState(false);
  const [showHighlights, setShowHighlights] = useState(true);
  const [panel, setPanel] = useState<Panel>(null);
  const [selection, setSelection] = useState<PendingSelection | null>(null);
  const [offerOpen, setOfferOpen] = useState(offer !== null);
  const [finishDismissed, setFinishDismissed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const chrome = useAutoHide(zen, menuOpen);
  const fullscreen = useFullscreen();
  const reading = useReadingSession({ bookId: book.id, enabled: true });

  // --- Ukuran halaman & zoom ---------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    void pdf.getPage(1).then((first) => {
      const viewport = first.getViewport({ scale: 1 });
      if (!cancelled) setBase({ width: viewport.width, height: viewport.height });
    });
    return () => {
      cancelled = true;
    };
  }, [pdf]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    setViewportWidth(el.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setViewportWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const fitScale =
    base && viewportWidth > 0
      ? Math.min(viewportWidth - SIDE_PADDING, MAX_FIT_WIDTH) / base.width
      : 1;
  const scale = Math.round(fitScale * zoom * 1000) / 1000;
  const ready = base !== null && viewportWidth > 0;

  const sizeOf = useCallback(
    (pageNumber: number): PageSize => sizes.get(pageNumber) ?? base ?? { width: 612, height: 792 },
    [sizes, base],
  );

  const rememberSize = useCallback(
    (pageNumber: number, width: number, height: number) => {
      // Hanya halaman yang ukurannya beda dari halaman 1 yang disimpan, supaya tidak re-render terus.
      if (base && Math.abs(base.width - width) < 1 && Math.abs(base.height - height) < 1) return;
      setSizes((current) => {
        const known = current.get(pageNumber);
        if (known && Math.abs(known.width - width) < 1 && Math.abs(known.height - height) < 1) {
          return current;
        }
        return new Map(current).set(pageNumber, { width, height });
      });
    },
    [base],
  );

  // React Compiler tidak dipakai di proyek ini; peringatan ini hanya soal memoisasi otomatis.
  // eslint-disable-next-line react-hooks/incompatible-library -- API TanStack Virtual memang mutable
  const virtualizer = useVirtualizer({
    count: ready ? numPages : 0,
    getScrollElement: () => scrollRef.current,
    estimateSize: (index) => Math.round(sizeOf(index + 1).height * scale) + GAP,
    overscan: 2,
    paddingStart: 8,
    paddingEnd: 48,
  });

  const pageRef = useRef(page);
  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  // Ukuran perkiraan berubah saat zoom / ukuran halaman diketahui.
  useEffect(() => {
    virtualizer.measure();
  }, [virtualizer, scale, sizes]);

  // Lompat ke halaman awal, dan tetap di halaman yang sama saat zoom berubah.
  useEffect(() => {
    if (!ready) return;
    virtualizer.scrollToIndex(pageRef.current - 1, { align: 'start' });
  }, [ready, scale, virtualizer]);

  // --- Navigasi -------------------------------------------------------------------------------
  const lastActivity = useRef(0);
  const { activity } = reading;
  const markActivity = useCallback(() => {
    const now = Date.now();
    if (now - lastActivity.current < ACTIVITY_THROTTLE_MS) return;
    lastActivity.current = now;
    activity();
  }, [activity]);

  const goTo = useCallback(
    (target: number) => {
      const next = clamp(Math.round(target), 1, numPages);
      virtualizer.scrollToIndex(next - 1, { align: 'start' });
      setPage(next);
      markActivity();
    },
    [virtualizer, numPages, markActivity],
  );

  useEffect(() => {
    goToRef.current = goTo;
  }, [goTo, goToRef]);

  const zoomBy = useCallback((delta: number) => {
    setZoom((z) => Math.round(clamp(z + delta, MIN_ZOOM, MAX_ZOOM) * 10) / 10);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) {
        return;
      }
      if (event.key === 'ArrowRight') goTo(pageRef.current + 1);
      else if (event.key === 'ArrowLeft') goTo(pageRef.current - 1);
      else if (event.key === 'Escape') setZen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goTo]);

  // --- Seleksi teks → highlight ---------------------------------------------------------------
  const scaleRef = useRef(scale);
  useEffect(() => {
    scaleRef.current = scale;
  }, [scale]);
  const mouseDown = useRef(false);
  const selectionTimer = useRef<number | undefined>(undefined);

  const readSelection = useCallback(() => {
    const container = scrollRef.current;
    const sel = window.getSelection();
    if (!container || !sel || sel.isCollapsed || sel.rangeCount === 0) {
      setSelection(null);
      return;
    }
    const range = sel.getRangeAt(0);
    const node = range.startContainer;
    const element = node instanceof Element ? node : node.parentElement;
    const pageEl = element?.closest<HTMLElement>('[data-reader-page]');
    if (!pageEl || !container.contains(pageEl)) {
      setSelection(null);
      return;
    }
    const pageRect = pageEl.getBoundingClientRect();
    // Seleksi lintas halaman dipotong ke halaman awal (satu highlight = satu halaman).
    const clientRects = Array.from(range.getClientRects()).filter(
      (r) =>
        r.bottom > pageRect.top &&
        r.top < pageRect.bottom &&
        r.right > pageRect.left &&
        r.left < pageRect.right,
    );
    const rects = normalizeRects(clientRects, pageRect, scaleRef.current);
    const text = sel.toString().replace(/\s+/g, ' ').trim();
    const last = clientRects.at(-1);
    if (rects.length === 0 || !text || !last) {
      setSelection(null);
      return;
    }
    setSelection({
      page: Number(pageEl.dataset.readerPage),
      rects,
      text: text.slice(0, MAX_EXCERPT),
      anchor: { x: last.left + last.width / 2, y: last.bottom },
    });
  }, []);

  const scheduleSelection = useCallback(() => {
    window.clearTimeout(selectionTimer.current);
    selectionTimer.current = window.setTimeout(readSelection, 250);
  }, [readSelection]);

  useEffect(() => {
    // Seleksi lewat gagang di HP tidak memicu pointerup: pantau selectionchange (di-debounce).
    const onChange = () => {
      if (!mouseDown.current) scheduleSelection();
    };
    const onUp = () => {
      if (!mouseDown.current) return;
      mouseDown.current = false;
      scheduleSelection();
    };
    document.addEventListener('selectionchange', onChange);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.clearTimeout(selectionTimer.current);
      document.removeEventListener('selectionchange', onChange);
      window.removeEventListener('pointerup', onUp);
    };
  }, [scheduleSelection]);

  const saveHighlight = (color: string) => {
    if (!selection || !annotationRepo) return;
    void annotationRepo.create({
      book_id: book.id,
      kind: 'highlight',
      location: formatLocation({
        kind: 'pdf-highlight',
        page: selection.page,
        rects: selection.rects,
      }),
      excerpt: selection.text,
      note: null,
      color,
    });
    window.getSelection()?.removeAllRanges();
    setSelection(null);
    setShowHighlights(true);
  };

  const highlightsByPage = useMemo(() => {
    const map = new Map<number, PageHighlight[]>();
    for (const a of annotations) {
      if (a.kind !== 'highlight') continue;
      const location = parseLocation(a.location);
      if (location?.kind !== 'pdf-highlight') continue;
      const list = map.get(location.page) ?? [];
      list.push({ id: a.id, color: a.color ?? HIGHLIGHT_COLORS[0].value, rects: location.rects });
      map.set(location.page, list);
    }
    return map;
  }, [annotations]);

  // --- Bookmark (satu per buku, maju otomatis seperti Insbook) --------------------------------
  const bookmark = useMemo(
    () =>
      annotations
        .filter((a) => a.kind === 'bookmark')
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0] ?? null,
    [annotations],
  );
  const bookmarkPage = bookmark ? locationPage(parseLocation(bookmark.location)) : null;

  const toggleBookmark = () => {
    if (!annotationRepo) return;
    const location = formatLocation({ kind: 'page', page });
    if (bookmark && bookmarkPage === page) void annotationRepo.softDelete(bookmark.id);
    else if (bookmark) void annotationRepo.update(bookmark.id, { location });
    else {
      void annotationRepo.create({
        book_id: book.id,
        kind: 'bookmark',
        location,
        excerpt: null,
        note: null,
        color: null,
      });
    }
  };

  // --- Progres: disimpan 5 detik setelah berhenti di satu halaman, dan saat keluar ----------
  const deviceId = useRef<string | null>(null);
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    void currentDeviceId(platform, session.userId, Date.now()).then((id) => {
      if (!cancelled) deviceId.current = id;
    });
    return () => {
      cancelled = true;
    };
  }, [platform, session]);

  useEffect(() => {
    // Jumlah halaman sebenarnya baru diketahui setelah PDF dibuka (buku dari katalog/tautan).
    if (booksRepo && book.total_pages !== numPages) {
      void booksRepo.update(book.id, { total_pages: numPages });
    }
  }, [booksRepo, book.id, book.total_pages, numPages]);

  const savedPage = useRef(page);
  const latest = useRef({ page, bookmark });
  useEffect(() => {
    latest.current = { page, bookmark };
  }, [page, bookmark]);

  const flush = useCallback(async () => {
    const { page: current, bookmark: mark } = latest.current;
    if (current === savedPage.current || !progressRepo) return;
    savedPage.current = current;
    const location = formatLocation({ kind: 'page', page: current });
    const percent = pdfProgress(current, numPages);
    await writeOwnPosition(db.kv, book.id, { location, percent });
    await saveProgress({
      repo: progressRepo,
      bookId: book.id,
      location,
      percent,
      isLastPage: current === numPages,
      deviceId: deviceId.current,
      nowIso: new Date().toISOString(),
    });
    if (mark && annotationRepo) {
      const markPage = locationPage(parseLocation(mark.location));
      const next = advanceBookmark(markPage, current);
      if (next !== null && next !== markPage) {
        await annotationRepo.update(mark.id, {
          location: formatLocation({ kind: 'page', page: next }),
        });
      }
    }
  }, [progressRepo, annotationRepo, db, book.id, numPages]);

  useEffect(() => {
    if (page === savedPage.current) return;
    const timer = window.setTimeout(() => void flush(), SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [page, flush]);

  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);
  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === 'hidden') void flushRef.current();
    };
    const onPageHide = () => void flushRef.current();
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('pagehide', onPageHide);
      void flushRef.current();
    };
  }, []);

  const percent = pdfProgress(page, numPages);
  const showFinishOffer =
    !finishDismissed &&
    !progress?.finished_at &&
    finishState(percent, page === numPages) === 'offer';

  const markFinished = () => {
    setFinishDismissed(true);
    if (!progressRepo) return;
    void setFinished({
      repo: progressRepo,
      bookId: book.id,
      finished: true,
      deviceId: deviceId.current,
      nowIso: new Date().toISOString(),
    });
  };

  // --- Interaksi permukaan baca ---------------------------------------------------------------
  const lastPointer = useRef<string>('mouse');
  const onPointerDown = (event: PointerEvent) => {
    lastPointer.current = event.pointerType;
    if (event.pointerType === 'mouse') mouseDown.current = true;
  };
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') chrome.show();
  };
  const onSurfaceClick = (event: MouseEvent) => {
    // Ketukan (bukan klik mouse) memunculkan/menyembunyikan toolbar, kecuali saat menyeleksi teks.
    if (lastPointer.current === 'mouse' || zen) return;
    if ((event.target as HTMLElement).closest('a')) return;
    if (window.getSelection()?.isCollapsed === false) return;
    chrome.toggle();
  };

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const item = virtualizer.getVirtualItemForOffset(el.scrollTop + el.clientHeight * 0.35);
    if (item) setPage(item.index + 1);
    if (selection) scheduleSelection();
    markActivity();
  };

  const maxPageWidth = Math.round((base?.width ?? 612) * scale) + SIDE_PADDING;
  const replacing = useRef(false);

  return (
    <div className="fixed inset-0 bg-muted">
      <ReaderToolbar
        title={book.title}
        page={page}
        total={numPages}
        scale={zoom}
        hidden={chrome.hidden}
        bookmarked={bookmarkPage === page}
        showHighlights={showHighlights}
        fullscreen={fullscreen.active}
        session={reading.status}
        onGoTo={goTo}
        onZoom={zoomBy}
        onToggleBookmark={toggleBookmark}
        onToggleHighlights={() => setShowHighlights((v) => !v)}
        onOpenNotes={() => setPanel('notes')}
        onOpenOutline={() => setPanel('outline')}
        onOpenSearch={() => setPanel('search')}
        onZen={() => setZen(true)}
        onToggleFullscreen={fullscreen.toggle}
        onMenuOpenChange={setMenuOpen}
      />

      {zen ? (
        <Button
          variant="secondary"
          size="icon"
          className="fixed top-[max(0.75rem,env(safe-area-inset-top))] right-3 z-40 opacity-60 shadow hover:opacity-100"
          aria-label={t('books.reader.unlock')}
          title={t('books.reader.unlock')}
          onClick={() => setZen(false)}
        >
          <Lock aria-hidden="true" strokeWidth={1.75} />
        </Button>
      ) : null}

      <div
        ref={scrollRef}
        role="document"
        aria-label={book.title}
        className="h-full overflow-auto overscroll-contain"
        onScroll={onScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onClick={onSurfaceClick}
      >
        <div
          className="relative mx-auto"
          style={{
            height: virtualizer.getTotalSize(),
            width: Math.max(viewportWidth, maxPageWidth),
          }}
        >
          {virtualizer.getVirtualItems().map((item) => {
            const pageNumber = item.index + 1;
            const size = sizeOf(pageNumber);
            return (
              <div
                key={item.key}
                data-index={item.index}
                ref={virtualizer.measureElement}
                className="absolute top-0 left-0 flex w-full justify-center"
                style={{ transform: `translateY(${String(item.start)}px)`, paddingBottom: GAP }}
              >
                <div
                  data-reader-page={pageNumber}
                  className="relative overflow-hidden bg-white shadow-md"
                  style={{
                    width: Math.round(size.width * scale),
                    height: Math.round(size.height * scale),
                  }}
                >
                  <Page
                    pageNumber={pageNumber}
                    scale={scale}
                    loading={null}
                    error={null}
                    onLoadSuccess={(p) =>
                      rememberSize(pageNumber, p.originalWidth, p.originalHeight)
                    }
                  />
                  {showHighlights ? (
                    <HighlightLayer items={highlightsByPage.get(pageNumber)} scale={scale} />
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selection ? (
        <SelectionPopup
          anchor={selection.anchor}
          labels={ui.highlightLabels}
          onPick={saveHighlight}
          onCancel={() => {
            window.getSelection()?.removeAllRanges();
            setSelection(null);
          }}
        />
      ) : null}

      {offerOpen && offer ? (
        <Banner
          message={t('books.reader.resume', {
            page: offer.page,
            device: offer.deviceName ?? t('books.reader.otherDevice'),
          })}
          confirm={t('books.reader.resumeYes')}
          dismiss={t('books.reader.resumeNo')}
          onConfirm={() => {
            goTo(offer.page);
            setOfferOpen(false);
          }}
          onDismiss={() => setOfferOpen(false)}
        />
      ) : showFinishOffer ? (
        <Banner
          message={t('books.reader.finishOffer')}
          confirm={t('books.reader.finishYes')}
          dismiss={t('books.reader.finishLater')}
          onConfirm={markFinished}
          onDismiss={() => setFinishDismissed(true)}
        />
      ) : null}

      <NotesPanel
        open={panel === 'notes'}
        onOpenChange={(open) => setPanel(open ? 'notes' : null)}
        bookId={book.id}
        page={page}
        annotations={annotations}
        onJump={goTo}
      />
      <OutlinePanel
        open={panel === 'outline'}
        onOpenChange={(open) => setPanel(open ? 'outline' : null)}
        onJump={goTo}
      />
      <SearchPanel
        open={panel === 'search'}
        onOpenChange={(open) => setPanel(open ? 'search' : null)}
        pdf={pdf}
        onJump={goTo}
      />

      <ConfirmDialog
        open={reading.status === 'conflict'}
        onOpenChange={(open) => {
          if (!open && !replacing.current) reading.keepOther();
        }}
        title={t('books.reader.session.conflictTitle')}
        description={t('books.reader.session.conflictDescription')}
        confirmLabel={t('books.reader.session.replace')}
        cancelLabel={t('books.reader.session.keep')}
        onConfirm={() => {
          replacing.current = true;
          void reading.replaceOther();
        }}
      />
    </div>
  );
}

function HighlightLayer({ items, scale }: { items: PageHighlight[] | undefined; scale: number }) {
  if (!items?.length) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[3] mix-blend-multiply"
    >
      {items.flatMap((h) =>
        denormalizeRects(h.rects, scale).map((r, i) => (
          <div
            key={`${h.id}-${String(i)}`}
            className="absolute rounded-[2px] opacity-60"
            style={{
              left: r.x,
              top: r.y,
              width: r.width,
              height: r.height,
              backgroundColor: h.color,
            }}
          />
        )),
      )}
    </div>
  );
}

function Banner({
  message,
  confirm,
  dismiss,
  onConfirm,
  onDismiss,
}: {
  message: string;
  confirm: string;
  dismiss: string;
  onConfirm: () => void;
  onDismiss: () => void;
}) {
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto flex w-[min(28rem,calc(100%-2rem))] flex-col gap-3 rounded-xl border bg-background p-4 shadow-lg"
    >
      <p className="text-sm">{message}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={onDismiss}>
          {dismiss}
        </Button>
        <Button onClick={onConfirm}>{confirm}</Button>
      </div>
    </div>
  );
}
