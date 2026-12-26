import {
  finishState,
  fractionProgress,
  parseLocation,
  type ReaderSettings,
  type RowOf,
} from '@lazy-breaker/core';
import { Button, ConfirmDialog, EmptyState } from '@lazy-breaker/ui';
import { deviceLabel } from '@/app/data/device';
import { ArrowLeft, FileWarning } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { EPUB, type TocItem } from '@/vendor/foliate-js/epub.js';
import { collapse, compare } from '@/vendor/foliate-js/epubcfi.js';
import { Overlayer } from '@/vendor/foliate-js/overlayer.js';
import '@/vendor/foliate-js/view.js';
import type { RelocateDetail, View, ViewEventMap } from '@/vendor/foliate-js/view.js';
import { createZipLoader } from '../lib/epub-loader';
import { guardEpubContent } from '../lib/epub-sanitize';
import {
  paginatorAttributes,
  READER_THEMES,
  readerCss,
  withAppTheme,
  type ReaderLook,
} from '../lib/epub-style';
import { HIGHLIGHT_COLORS } from '../lib/highlight-colors';
import { useUiSettings, useUpdateUiSettings } from '@/app/data/ui-settings';
import { useBackTo } from '@/shared/use-back-to';
import { useIsDark } from '@/shared/use-is-dark';
import { setFinished, type ResumeOffer } from '../lib/progress-store';
import { createEpubSearch } from '../lib/reader-search';
import { useAutoHide, useFullscreen } from '../lib/use-reader-chrome';
import { latestBookmark, useReaderProgress } from '../lib/use-reader-progress';
import { useReadingSession } from '../lib/use-reading-session';
import { NotesPanel } from './NotesPanel';
import { ReaderBanner, ReaderSpinner, ZenUnlockButton } from './ReaderParts';
import { ReaderSettingsPanel } from './ReaderSettingsPanel';
import { ReaderToolbar } from './ReaderToolbar';
import { SearchPanel } from './SearchPanel';
import { SelectionPopup } from './SelectionPopup';
import { TocPanel } from './TocPanel';
import { formatPercent } from '../lib/number-format';

export interface EpubReaderProps {
  book: RowOf<'books'>;
  file: Blob;
  annotations: RowOf<'book_annotations'>[];
  progress: RowOf<'reading_progress'> | null;
  /** CFI awal; null = awal isi buku. */
  startLocation: string | null;
  offer: ResumeOffer | null;
}

type Opened = { status: 'loading' } | { status: 'ready'; view: View } | { status: 'error' };

/** Posisi baca terakhir dari event `relocate`. */
interface Place {
  cfi: string;
  fraction: number;
  tocHref: string | null;
  tocLabel: string | null;
  atStart: boolean;
  atEnd: boolean;
}

interface PendingSelection {
  cfi: string;
  text: string;
  anchor: { x: number; y: number };
}

type Panel = 'notes' | 'outline' | 'search' | 'settings' | null;

const MAX_EXCERPT = 2000;
const ACTIVITY_THROTTLE_MS = 5000;
const WHEEL_THROTTLE_MS = 400;
const SEARCH_MARK = { draw: Overlayer.outline, drawOptions: { color: '#b8955a' } };

const isCfi = (value: string) => parseLocation(value)?.kind === 'cfi';

/** Urutan dua CFI; catatan umum (`book`) selalu di atas, CFI rusak dianggap setara. */
function compareLocations(a: string, b: string): number {
  if (a === b) return 0;
  if (a === 'book') return -1;
  if (b === 'book') return 1;
  try {
    return compare(a, b);
  } catch {
    return 0;
  }
}

/** Apakah awal `point` ada di dalam rentang `range` (bookmark di layar ini?). */
function cfiWithin(point: string, range: string): boolean {
  try {
    const start = collapse(point);
    return compare(start, collapse(range)) >= 0 && compare(start, collapse(range, true)) <= 0;
  } catch {
    return false;
  }
}

/** Bookmark EPUB maju ke posisi terjauh yang dibaca (perilaku Insbook). */
function advanceCfiBookmark(bookmarkLocation: string, current: string): string | null {
  if (!isCfi(bookmarkLocation) || !isCfi(current)) return null;
  try {
    return compare(collapse(current), collapse(bookmarkLocation)) > 0 ? current : null;
  } catch {
    return null;
  }
}

function toPlace(view: View, detail: RelocateDetail): Place {
  return {
    cfi: detail.cfi,
    fraction: detail.fraction,
    tocHref: detail.tocItem?.href ?? null,
    tocLabel: detail.tocItem?.label.trim() || null,
    // Renderer tata letak tetap tidak punya atStart/atEnd.
    atStart: view.renderer.atStart ?? detail.fraction <= 0,
    atEnd: view.renderer.atEnd ?? detail.fraction >= 0.999,
  };
}

/** Pengaturan terakhir yang diterapkan per view (lihat `applySettings`). */
const appliedSettings = new WeakMap<View, string>();

/**
 * Idempoten: nilai yang sama tidak diterapkan ulang. Setiap `setStyles`/atribut membuat foliate
 * menata ulang bab, dan di mode gulir posisi bisa melompat ke jangkar lama (perilaku upstream),
 * jadi render ulang React (mis. setelah highlight disimpan) tidak boleh memicunya.
 */
function applySettings(view: View, settings: ReaderLook): void {
  const key = JSON.stringify(settings);
  if (appliedSettings.get(view) === key) return;
  appliedSettings.set(view, key);
  // Overlay highlight digambar di atas teks: multiply di latar terang, normal di tema gelap.
  view.style.setProperty(
    '--overlayer-highlight-opacity',
    settings.theme === 'dark' ? '0.4' : '0.5',
  );
  view.style.setProperty(
    '--overlayer-highlight-blend-mode',
    settings.theme === 'dark' ? 'normal' : 'multiply',
  );
  if (view.isFixedLayout) return;
  for (const [name, value] of Object.entries(paginatorAttributes(settings))) {
    view.renderer.setAttribute(name, value);
  }
  view.renderer.setStyles?.(readerCss(settings));
}

/** Tautan luar dari buku: hanya http(s)/mailto, tanpa akses balik ke jendela aplikasi. */
function openExternal(href: string): void {
  try {
    const url = new URL(href);
    if (['http:', 'https:', 'mailto:'].includes(url.protocol)) {
      window.open(url.href, '_blank', 'noopener,noreferrer');
    }
  } catch {
    // href tidak valid: abaikan.
  }
}

/** Label bab per indeks bagian, dari daftar isi (bagian tanpa entri memakai bab sebelumnya). */
function sectionLabels(view: View): (index: number) => string | null {
  const labels = new Map<number, string>();
  const walk = (items: TocItem[]) => {
    for (const item of items) {
      try {
        const index = view.book.resolveHref(item.href)?.index;
        const label = item.label.trim();
        if (index !== undefined && index >= 0 && label && !labels.has(index)) {
          labels.set(index, label);
        }
      } catch {
        // href daftar isi yang rusak dilewati.
      }
      if (item.subitems) walk(item.subitems);
    }
  };
  walk(view.book.toc ?? []);
  return (index) => {
    for (let i = index; i >= 0; i -= 1) {
      const label = labels.get(i);
      if (label) return label;
    }
    return null;
  };
}

function EpubError() {
  const { t } = useTranslation();
  const backTo = useBackTo('/focus?view=books');
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center gap-2 border-b px-2 py-1 pt-[max(0.25rem,env(safe-area-inset-top))]">
        <Button asChild variant="ghost" size="icon">
          <Link to={backTo} aria-label={t('common.back')}>
            <ArrowLeft aria-hidden="true" strokeWidth={1.75} />
          </Link>
        </Button>
        <h1 className="sr-only">{t('books.readerTitle')}</h1>
      </header>
      <div className="flex flex-1 items-center justify-center">
        <EmptyState icon={FileWarning} title={t('books.reader.errors.epub')} />
      </div>
    </div>
  );
}

/**
 * Reader EPUB (07 §3.2) memakai foliate-js: mode halaman/gulir, pengaturan baca, daftar isi,
 * cari, highlight 4 warna, bookmark, catatan, progres CFI, dan Sesi Membaca otomatis.
 * Dimuat lazy oleh ReaderLoader. Konten buku dijaga `guardEpubContent` (skrip tidak jalan).
 */
export default function EpubReader(props: EpubReaderProps) {
  const { file, startLocation } = props;
  const hostRef = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState<Opened>({ status: 'loading' });
  const { ui } = useUiSettings();
  const dark = useIsDark();
  const settings = useMemo(() => withAppTheme(ui.reader, dark), [ui.reader, dark]);
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);
  const startRef = useRef(startLocation);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    // Dibaca lewat fungsi: analisis alur TS tidak melihat perubahan dari fungsi cleanup.
    const run = { cancelled: false };
    const cancelled = () => run.cancelled;
    let epub: EPUB | null = null;
    const view = document.createElement('foliate-view');
    view.className = 'block size-full';

    void (async () => {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const book = await new EPUB(createZipLoader(bytes)).init();
      epub = book;
      if (cancelled()) return;
      // Penjaga dipasang sebelum bab pertama dimuat.
      guardEpubContent(book.transformTarget);
      host.append(view);
      await view.open(book);
      applySettings(view, settingsRef.current);
      await view.init({ lastLocation: startRef.current, showTextStart: true });
      if (!cancelled()) setOpened({ status: 'ready', view });
    })().catch((error: unknown) => {
      console.warn('EPUB gagal dibuka', error);
      if (!cancelled()) setOpened({ status: 'error' });
    });

    return () => {
      run.cancelled = true;
      try {
        view.close();
      } catch {
        // Renderer belum sempat menampilkan bab.
      }
      view.remove();
      epub?.destroy();
    };
  }, [file]);

  if (opened.status === 'error') return <EpubError />;
  const theme = READER_THEMES[settings.theme];
  return (
    <div className="fixed inset-0" style={{ background: theme.background }}>
      <div ref={hostRef} className="absolute inset-x-0 top-[env(safe-area-inset-top)] bottom-0" />
      {opened.status === 'ready' ? (
        <ReaderView {...props} view={opened.view} settings={settings} />
      ) : (
        <div className="absolute inset-0 bg-background">
          <ReaderSpinner />
        </div>
      )}
    </div>
  );
}

function ReaderView({
  view,
  settings,
  book,
  annotations,
  progress,
  startLocation,
  offer,
}: EpubReaderProps & { view: View; settings: ReaderLook }) {
  const { t, i18n } = useTranslation();
  const progressRepo = useRepository('reading_progress');
  const annotationRepo = useRepository('book_annotations');
  const { ui } = useUiSettings();

  const [place, setPlace] = useState<Place | null>(() =>
    view.lastLocation ? toPlace(view, view.lastLocation) : null,
  );
  const [zen, setZen] = useState(false);
  const [showHighlights, setShowHighlights] = useState(true);
  const [panel, setPanel] = useState<Panel>(null);
  const [selection, setSelection] = useState<PendingSelection | null>(null);
  const [offerOpen, setOfferOpen] = useState(offer !== null);
  const [finishDismissed, setFinishDismissed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const chrome = useAutoHide(zen, menuOpen || panel !== null);
  const fullscreen = useFullscreen();
  const reading = useReadingSession({ bookId: book.id, enabled: true });
  const labelOf = useMemo(() => sectionLabels(view), [view]);

  // --- Pengaturan baca ------------------------------------------------------------------------
  useEffect(() => {
    applySettings(view, settings);
  }, [view, settings]);

  const updateUi = useUpdateUiSettings();
  const changeSettings = (update: (current: ReaderSettings) => ReaderSettings) => {
    updateUi((current) => ({ reader: update(current.reader) }));
  };

  // --- Aktivitas & navigasi -------------------------------------------------------------------
  const lastActivity = useRef(0);
  const { activity } = reading;
  const markActivity = useCallback(() => {
    const now = Date.now();
    if (now - lastActivity.current < ACTIVITY_THROTTLE_MS) return;
    lastActivity.current = now;
    activity();
  }, [activity]);

  const goTo = useCallback(
    (target: string) => {
      void view.goTo(target).then(markActivity);
    },
    [view, markActivity],
  );

  const lastWheel = useRef(0);
  const onWheel = useCallback(
    (event: WheelEvent) => {
      // Mode gulir memakai gulir biasa; di mode halaman roda mouse membalik halaman.
      if (view.isFixedLayout || settings.flow === 'scrolled' || Math.abs(event.deltaY) < 4) return;
      const now = Date.now();
      if (now - lastWheel.current < WHEEL_THROTTLE_MS) return;
      lastWheel.current = now;
      void (event.deltaY > 0 ? view.next() : view.prev());
    },
    [view, settings.flow],
  );

  // --- Seleksi teks → highlight ---------------------------------------------------------------
  const selectionTimer = useRef<number | undefined>(undefined);
  const readSelection = useCallback(
    (doc: Document, index: number) => {
      const sel = doc.getSelection();
      const frame = doc.defaultView?.frameElement;
      if (!sel || sel.isCollapsed || sel.rangeCount === 0 || !frame) {
        setSelection(null);
        return;
      }
      const range = sel.getRangeAt(0);
      const text = sel.toString().replace(/\s+/g, ' ').trim();
      const rects = range.getClientRects();
      const last = rects[rects.length - 1];
      if (!text || !last) {
        setSelection(null);
        return;
      }
      const frameRect = frame.getBoundingClientRect();
      setSelection({
        cfi: view.getCFI(index, range),
        text: text.slice(0, MAX_EXCERPT),
        anchor: { x: frameRect.left + last.left + last.width / 2, y: frameRect.top + last.bottom },
      });
    },
    [view],
  );

  const saveHighlight = (color: string) => {
    if (!selection || !annotationRepo) return;
    void annotationRepo.create({
      book_id: book.id,
      kind: 'highlight',
      location: selection.cfi,
      excerpt: selection.text,
      note: null,
      color,
    });
    view.deselect();
    setSelection(null);
    setShowHighlights(true);
  };

  // --- Event dari foliate-view dan dokumen bab ------------------------------------------------
  const handlers = useRef({
    readSelection,
    markActivity,
    onWheel,
    toggleChrome: chrome.toggle,
    showChrome: chrome.show,
    exitZen: () => setZen(false),
    scrolled: settings.flow === 'scrolled',
  });
  useEffect(() => {
    handlers.current = {
      readSelection,
      markActivity,
      onWheel,
      toggleChrome: chrome.toggle,
      showChrome: chrome.show,
      exitZen: () => setZen(false),
      scrolled: settings.flow === 'scrolled',
    };
  });

  const attachedDocs = useRef(new WeakSet<Document>());
  const attachDoc = useCallback(
    (doc: Document, index: number) => {
      if (attachedDocs.current.has(doc)) return;
      attachedDocs.current.add(doc);
      let pointer = 'mouse';
      let mouseDown = false;
      const schedule = () => {
        window.clearTimeout(selectionTimer.current);
        selectionTimer.current = window.setTimeout(
          () => handlers.current.readSelection(doc, index),
          250,
        );
      };
      doc.addEventListener('pointerdown', (event) => {
        pointer = event.pointerType;
        if (pointer === 'mouse') mouseDown = true;
      });
      doc.addEventListener('pointerup', () => {
        if (!mouseDown) return;
        mouseDown = false;
        schedule();
      });
      // Seleksi lewat gagang di HP tidak memicu pointerup: pantau selectionchange.
      doc.addEventListener('selectionchange', () => {
        if (!mouseDown) schedule();
      });
      doc.addEventListener('pointermove', (event) => {
        if (event.pointerType === 'mouse') handlers.current.showChrome();
      });
      doc.addEventListener('wheel', (event) => handlers.current.onWheel(event), { passive: true });
      doc.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowLeft') void view.goLeft();
        else if (event.key === 'ArrowRight') void view.goRight();
        else if (event.key === 'Escape') handlers.current.exitZen();
      });
      doc.addEventListener('click', (event) => {
        // Tautan sudah ditangani foliate-view; ketukan saat menyeleksi tidak membalik halaman.
        // `instanceof Element` gagal lintas iframe (realm berbeda), jadi cek nodeType.
        const node = event.target as Node | null;
        const element =
          node?.nodeType === Node.ELEMENT_NODE ? (node as Element) : node?.parentElement;
        if (element?.closest('a[href]')) return;
        if (doc.getSelection()?.isCollapsed === false) return;
        const frame = doc.defaultView?.frameElement;
        if (!frame) return;
        const x = frame.getBoundingClientRect().left + event.clientX;
        const width = window.innerWidth;
        if (!handlers.current.scrolled && !view.isFixedLayout && x < width * 0.25) {
          void view.prev();
        } else if (!handlers.current.scrolled && !view.isFixedLayout && x > width * 0.75) {
          void view.next();
        } else if (pointer !== 'mouse') {
          handlers.current.toggleChrome();
        }
      });
    },
    [view],
  );

  // Event `load`/`relocate` bab pertama terjadi sebelum komponen ini dipasang: ambil dari view.
  useEffect(() => {
    for (const { doc, index } of view.renderer.getContents()) attachDoc(doc, index);

    const onRelocate = (event: CustomEvent<RelocateDetail>) => {
      setPlace(toPlace(view, event.detail));
      handlers.current.markActivity();
    };
    const onLoad = (event: CustomEvent<{ doc: Document; index: number }>) => {
      attachDoc(event.detail.doc, event.detail.index);
    };
    const onExternal = (event: CustomEvent<{ href_: string }>) => {
      event.preventDefault();
      openExternal(event.detail.href_);
    };
    const onDraw = (event: ViewEventMap['draw-annotation']) => {
      event.detail.draw(Overlayer.highlight, {
        color: event.detail.annotation.color ?? HIGHLIGHT_COLORS[0].value,
      });
    };
    // Roda mouse di margin sekitar iframe (di luar dokumen bab).
    const onWheelOutside = (event: WheelEvent) => handlers.current.onWheel(event);
    view.addEventListener('relocate', onRelocate);
    view.addEventListener('load', onLoad);
    view.addEventListener('external-link', onExternal);
    view.addEventListener('draw-annotation', onDraw);
    view.addEventListener('wheel', onWheelOutside, { passive: true });
    return () => {
      view.removeEventListener('relocate', onRelocate);
      view.removeEventListener('load', onLoad);
      view.removeEventListener('external-link', onExternal);
      view.removeEventListener('draw-annotation', onDraw);
      view.removeEventListener('wheel', onWheelOutside);
      window.clearTimeout(selectionTimer.current);
    };
  }, [view, attachDoc]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          'input, textarea, select, [contenteditable="true"], [role="dialog"], [role="alertdialog"]',
        )
      ) {
        return;
      }
      if (event.key === 'ArrowLeft') void view.goLeft();
      else if (event.key === 'ArrowRight') void view.goRight();
      else if (event.key === 'Escape') setZen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view]);

  // --- Highlight: digambar foliate di overlay setiap bab --------------------------------------
  const highlights = useMemo(
    () =>
      new Map(
        // Overlay foliate menyimpan satu gambar per CFI: dua highlight di rentang yang persis sama
        // tampil satu. Diurutkan lama → baru supaya warna highlight terbaru yang menang (pasti,
        // tidak bergantung urutan sync); menghapusnya menampilkan yang lain lagi.
        annotations
          .filter((a) => a.kind === 'highlight' && isCfi(a.location))
          .sort((a, b) => a.updated_at.localeCompare(b.updated_at))
          .map((a) => [a.location, a.color ?? HIGHLIGHT_COLORS[0].value] as const),
      ),
    [annotations],
  );
  const wanted = useMemo(
    () => (showHighlights ? highlights : new Map<string, string>()),
    [showHighlights, highlights],
  );
  const drawn = useRef(new Map<string, string>());
  useEffect(() => {
    for (const value of [...drawn.current.keys()]) {
      if (wanted.has(value)) continue;
      void view.deleteAnnotation({ value }).catch(() => undefined);
      drawn.current.delete(value);
    }
    for (const [value, color] of wanted) {
      if (drawn.current.get(value) === color) continue;
      void view.addAnnotation({ value, color }).catch(() => undefined);
      drawn.current.set(value, color);
    }
  }, [view, wanted]);

  useEffect(() => {
    // Bab baru dimuat: overlay-nya kosong, gambar ulang highlight milik bab itu.
    const onOverlay = (event: CustomEvent<{ index: number }>) => {
      for (const [value, color] of drawn.current) {
        try {
          if (view.resolveCFI(value).index !== event.detail.index) continue;
        } catch {
          continue;
        }
        void view.addAnnotation({ value, color }).catch(() => undefined);
      }
    };
    view.addEventListener('create-overlay', onOverlay);
    return () => view.removeEventListener('create-overlay', onOverlay);
  }, [view]);

  // --- Bookmark & progres ---------------------------------------------------------------------
  const bookmark = useMemo(() => latestBookmark(annotations), [annotations]);
  const bookmarkHere = !!bookmark && !!place && cfiWithin(bookmark.location, place.cfi);

  const toggleBookmark = () => {
    if (!annotationRepo || !place) return;
    if (bookmark && bookmarkHere) void annotationRepo.softDelete(bookmark.id);
    else if (bookmark) void annotationRepo.update(bookmark.id, { location: place.cfi });
    else {
      void annotationRepo.create({
        book_id: book.id,
        kind: 'bookmark',
        location: place.cfi,
        excerpt: null,
        note: null,
        color: null,
      });
    }
  };

  const percent = place ? fractionProgress(place.fraction) : 0;
  const position = useMemo(
    () =>
      place
        ? { location: place.cfi, percent: fractionProgress(place.fraction), isLast: place.atEnd }
        : null,
    [place],
  );
  const { deviceId } = useReaderProgress({
    bookId: book.id,
    initialLocation: startLocation,
    position,
    bookmark,
    advance: advanceCfiBookmark,
  });

  const showFinishOffer =
    !finishDismissed &&
    !progress?.finished_at &&
    !!place &&
    finishState(percent, place.atEnd) === 'offer';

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

  // --- Panel ----------------------------------------------------------------------------------
  const describe = useCallback(
    (location: string) => {
      if (location === 'book') return t('books.annotations.general');
      try {
        const chapter = labelOf(view.resolveCFI(location).index);
        if (chapter) return chapter;
      } catch {
        // CFI rusak: label umum.
      }
      return t('books.annotations.position');
    },
    [labelOf, view, t],
  );
  const searchEngine = useMemo(
    () => createEpubSearch(view, t('books.annotations.position'), SEARCH_MARK),
    [view, t],
  );
  const replacing = useRef(false);
  const tocItems = view.book.toc ?? [];

  return (
    <>
      <ReaderToolbar
        title={book.title}
        nav={{
          kind: 'flow',
          percent,
          atStart: place?.atStart ?? true,
          atEnd: place?.atEnd ?? false,
          onPrev: () => void view.prev(),
          onNext: () => void view.next(),
          onOpenSettings: () => setPanel('settings'),
        }}
        hidden={chrome.hidden}
        locked={zen}
        onReveal={chrome.show}
        bookmarked={bookmarkHere}
        showHighlights={showHighlights}
        fullscreen={fullscreen.active}
        session={reading.status}
        onToggleBookmark={toggleBookmark}
        onToggleHighlights={() => setShowHighlights((v) => !v)}
        onOpenNotes={() => setPanel('notes')}
        onOpenOutline={() => setPanel('outline')}
        onOpenSearch={() => setPanel('search')}
        onZen={() => setZen(true)}
        onToggleFullscreen={fullscreen.toggle}
        onMenuOpenChange={setMenuOpen}
      />

      {zen ? <ZenUnlockButton onUnlock={() => setZen(false)} /> : null}

      <ProgressFooter
        hidden={chrome.hidden}
        locked={zen}
        onReveal={chrome.show}
        fraction={place?.fraction ?? 0}
        chapter={place?.tocLabel ?? null}
        onSeek={(fraction) => void view.goToFraction(fraction).then(markActivity)}
      />

      {selection ? (
        <SelectionPopup
          anchor={selection.anchor}
          labels={ui.highlightLabels}
          onPick={saveHighlight}
          onCancel={() => {
            view.deselect();
            setSelection(null);
          }}
        />
      ) : null}

      {offerOpen && offer ? (
        <ReaderBanner
          message={t('books.reader.resumePercent', {
            percent: Math.floor(offer.percent),
            device: offer.deviceName
              ? deviceLabel(offer.deviceName, t)
              : t('books.reader.otherDevice'),
          })}
          confirm={t('books.reader.resumeYes')}
          dismiss={t('books.reader.resumeNo')}
          onConfirm={() => {
            goTo(offer.location);
            setOfferOpen(false);
          }}
          onDismiss={() => setOfferOpen(false)}
        />
      ) : showFinishOffer ? (
        <ReaderBanner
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
        position={{
          location: place?.cfi ?? 'book',
          label: t('books.notes.forPosition', {
            place: place?.tocLabel ?? formatPercent(Math.floor(percent), i18n.language),
          }),
        }}
        annotations={annotations}
        onJump={goTo}
        compare={compareLocations}
        describe={describe}
      />
      <TocPanel
        open={panel === 'outline'}
        onOpenChange={(open) => setPanel(open ? 'outline' : null)}
        items={tocItems}
        current={place?.tocHref ?? null}
        onJump={goTo}
      />
      <SearchPanel
        open={panel === 'search'}
        onOpenChange={(open) => setPanel(open ? 'search' : null)}
        engine={searchEngine}
        onJump={goTo}
      />
      <ReaderSettingsPanel
        open={panel === 'settings'}
        onOpenChange={(open) => setPanel(open ? 'settings' : null)}
        settings={settings}
        onChange={changeSettings}
        fixedLayout={view.isFixedLayout}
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
    </>
  );
}

/** Bab saat ini + penggeser posisi buku; ikut tersembunyi bersama toolbar. */
function ProgressFooter({
  hidden,
  fraction,
  chapter,
  onSeek,
  locked,
  onReveal,
}: {
  hidden: boolean;
  locked: boolean;
  onReveal: () => void;
  fraction: number;
  chapter: string | null;
  onSeek: (fraction: number) => void;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<number | null>(null);
  const value = draft ?? Math.round(fraction * 1000);
  const commit = () => {
    if (draft === null) return;
    onSeek(draft / 1000);
    setDraft(null);
  };
  return (
    <footer
      inert={locked}
      onFocus={onReveal}
      className={
        'fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t bg-background/95 px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur transition-all duration-300' +
        (hidden ? ' pointer-events-none translate-y-full opacity-0' : '')
      }
    >
      <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
        {chapter ?? ' '}
      </span>
      <label className="sr-only" htmlFor="reader-seek">
        {t('books.reader.seek')}
      </label>
      <input
        id="reader-seek"
        type="range"
        min={0}
        max={1000}
        value={value}
        onChange={(event) => setDraft(Number(event.target.value))}
        onPointerUp={commit}
        onPointerCancel={commit}
        onKeyUp={commit}
        // Pembaca layar mengubah nilai tanpa tombol/pointer; lepas fokus juga menyimpan.
        onBlur={commit}
        className="w-[min(50vw,20rem)] accent-primary"
      />
      <span className="w-10 text-right text-xs tabular-nums text-muted-foreground">
        {Math.floor(fractionProgress(value / 1000))}%
      </span>
    </footer>
  );
}
