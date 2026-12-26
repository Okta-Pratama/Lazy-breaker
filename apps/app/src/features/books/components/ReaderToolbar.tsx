import { Button, cn } from '@lazy-breaker/ui';
import {
  ALargeSmall,
  ArrowLeft,
  BookmarkCheck,
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  ListTree,
  Lock,
  Maximize,
  Minimize,
  Menu,
  NotebookPen,
  Search,
  ZoomIn,
  ZoomOut,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useBackTo } from '@/shared/use-back-to';
import { useDocumentTitle } from '@/shared/use-document-title';
import type { ReaderSessionStatus } from '../lib/use-reading-session';
import { formatPercent } from '../lib/number-format';

/** Navigasi PDF (nomor halaman + zoom) atau EPUB (alur teks + persen + pengaturan baca). */
export type ReaderNav =
  | {
      kind: 'pages';
      page: number;
      total: number;
      zoom: number;
      onGoTo: (page: number) => void;
      onZoom: (delta: number) => void;
    }
  | {
      kind: 'flow';
      percent: number;
      atStart: boolean;
      atEnd: boolean;
      onPrev: () => void;
      onNext: () => void;
      onOpenSettings: () => void;
    };

export interface ReaderToolbarProps {
  title: string;
  nav: ReaderNav;
  hidden: boolean;
  /** Mode Zen: toolbar tidak bisa dijangkau sama sekali, juga dengan Tab. */
  locked?: boolean;
  /** Fokus keyboard masuk ke toolbar yang tersembunyi → tampilkan lagi. */
  onReveal?: () => void;
  bookmarked: boolean;
  showHighlights: boolean;
  fullscreen: boolean;
  session: ReaderSessionStatus;
  onToggleBookmark: () => void;
  onToggleHighlights: () => void;
  onOpenNotes: () => void;
  onOpenOutline: () => void;
  onOpenSearch: () => void;
  onZen: () => void;
  onToggleFullscreen: () => void;
  /** Menu ringkas (HP) dibuka/ditutup; reader menahan toolbar selama menu terbuka. */
  onMenuOpenChange?: (open: boolean) => void;
}

interface Action {
  key: string;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  pressed?: boolean;
}

/**
 * Toolbar reader (port Insbook): hilang sendiri saat idle, menu ringkas di HP.
 * Semua tombol ikon punya label yang bisa dibaca pembaca layar.
 */
export function ReaderToolbar(props: ReaderToolbarProps) {
  const { t, i18n } = useTranslation();
  const backTo = useBackTo('/focus?view=books');
  useDocumentTitle(props.title);
  const [menuOpen, setMenuOpenState] = useState(false);
  const setMenuOpen = (open: boolean) => {
    setMenuOpenState(open);
    props.onMenuOpenChange?.(open);
  };
  const [pageInput, setPageInput] = useState('');
  const { nav } = props;
  const menuRef = useRef<HTMLDivElement>(null);
  const onMenuOpenChange = props.onMenuOpenChange;

  // Menu HP tertutup dengan Escape atau ketukan di luar menu (seperti menu dropdown biasa).
  useEffect(() => {
    if (!menuOpen) return;
    const close = () => {
      setMenuOpenState(false);
      onMenuOpenChange?.(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    const onPointer = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) close();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [menuOpen, onMenuOpenChange]);

  const actions: Action[] = [
    {
      key: 'bookmark',
      icon: props.bookmarked ? BookmarkCheck : BookmarkPlus,
      label: props.bookmarked ? t('books.reader.bookmarkRemove') : t('books.reader.bookmarkAdd'),
      onClick: props.onToggleBookmark,
      pressed: props.bookmarked,
    },
    {
      key: 'highlights',
      icon: props.showHighlights ? Eye : EyeOff,
      label: props.showHighlights
        ? t('books.reader.highlightsHide')
        : t('books.reader.highlightsShow'),
      onClick: props.onToggleHighlights,
      pressed: props.showHighlights,
    },
    { key: 'notes', icon: NotebookPen, label: t('books.reader.notes'), onClick: props.onOpenNotes },
    {
      key: 'outline',
      icon: ListTree,
      label: t('books.reader.outline'),
      onClick: props.onOpenOutline,
    },
    { key: 'search', icon: Search, label: t('books.reader.search'), onClick: props.onOpenSearch },
    { key: 'zen', icon: Lock, label: t('books.reader.zen'), onClick: props.onZen },
    ...(nav.kind === 'flow'
      ? [
          {
            key: 'settings',
            icon: ALargeSmall,
            label: t('books.reader.settings.title'),
            onClick: nav.onOpenSettings,
          },
        ]
      : []),
    {
      key: 'fullscreen',
      icon: props.fullscreen ? Minimize : Maximize,
      label: props.fullscreen ? t('books.reader.exitFullscreen') : t('books.reader.fullscreen'),
      onClick: props.onToggleFullscreen,
    },
  ];

  function submitPage(event: SyntheticEvent) {
    event.preventDefault();
    if (nav.kind !== 'pages') return;
    const page = Number(pageInput);
    if (Number.isInteger(page) && page >= 1 && page <= nav.total) nav.onGoTo(page);
    setPageInput('');
  }

  const atStart = nav.kind === 'pages' ? nav.page <= 1 : nav.atStart;
  const atEnd = nav.kind === 'pages' ? nav.page >= nav.total : nav.atEnd;
  const goPrev = () => (nav.kind === 'pages' ? nav.onGoTo(nav.page - 1) : nav.onPrev());
  const goNext = () => (nav.kind === 'pages' ? nav.onGoTo(nav.page + 1) : nav.onNext());

  return (
    <header
      inert={props.locked}
      onFocus={props.onReveal}
      className={cn(
        'fixed inset-x-0 top-0 z-40 border-b bg-background/95 pt-[env(safe-area-inset-top)] shadow-sm backdrop-blur transition-all duration-300',
        props.hidden && '-translate-y-full opacity-0 pointer-events-none',
      )}
    >
      <div className="flex items-center gap-1 px-2 py-1">
        <Button asChild variant="ghost" size="icon">
          <Link to={backTo} aria-label={t('common.back')}>
            <ArrowLeft aria-hidden="true" strokeWidth={1.75} />
          </Link>
        </Button>
        <h1 className="hidden max-w-xs truncate text-sm font-semibold md:block">{props.title}</h1>

        <div className="mx-auto flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('books.reader.prev')}
            disabled={atStart}
            onClick={goPrev}
          >
            <ChevronLeft aria-hidden="true" strokeWidth={1.75} />
          </Button>
          {nav.kind === 'pages' ? (
            <form onSubmit={submitPage} className="flex items-center gap-1">
              <label className="sr-only" htmlFor="reader-page">
                {t('books.reader.goTo')}
              </label>
              <input
                id="reader-page"
                inputMode="numeric"
                placeholder={String(nav.page)}
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value.replace(/\D/g, ''))}
                className="h-9 w-12 rounded-md border border-input bg-card text-center text-sm tabular-nums"
              />
              <span className="text-sm tabular-nums text-muted-foreground">
                / {nav.total || '–'}
              </span>
            </form>
          ) : (
            <span className="min-w-12 text-center text-sm tabular-nums text-muted-foreground">
              {t('books.reader.percent', { percent: Math.floor(nav.percent) })}
            </span>
          )}
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('books.reader.next')}
            disabled={atEnd}
            onClick={goNext}
          >
            <ChevronRight aria-hidden="true" strokeWidth={1.75} />
          </Button>
        </div>

        <span
          role="status"
          className={cn(
            'hidden size-2.5 shrink-0 rounded-full sm:block',
            props.session === 'running'
              ? 'bg-success'
              : props.session === 'paused'
                ? 'bg-warning'
                : 'bg-transparent',
          )}
          aria-label={
            props.session === 'running'
              ? t('books.reader.session.running')
              : props.session === 'paused'
                ? t('books.reader.session.paused')
                : undefined
          }
        />

        {nav.kind === 'pages' ? (
          <div className="hidden items-center gap-0.5 lg:flex">
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('books.reader.zoomOut')}
              onClick={() => nav.onZoom(-0.2)}
            >
              <ZoomOut aria-hidden="true" strokeWidth={1.75} />
            </Button>
            <span className="w-12 text-center text-xs tabular-nums">
              {formatPercent(nav.zoom * 100, i18n.language)}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('books.reader.zoomIn')}
              onClick={() => nav.onZoom(0.2)}
            >
              <ZoomIn aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </div>
        ) : null}

        <div className="hidden items-center gap-0.5 sm:flex">
          {actions.map((a) => (
            <Button
              key={a.key}
              variant="ghost"
              size="icon"
              aria-label={a.label}
              title={a.label}
              aria-pressed={a.pressed}
              className={cn(a.pressed && 'text-primary')}
              onClick={a.onClick}
            >
              <a.icon aria-hidden="true" strokeWidth={1.75} />
            </Button>
          ))}
        </div>

        <div ref={menuRef} className="relative sm:hidden">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('books.reader.menu')}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Menu aria-hidden="true" strokeWidth={1.75} />
          </Button>
          {menuOpen ? (
            <div className="absolute top-full right-0 mt-1 flex w-60 flex-col rounded-lg border bg-background p-1 shadow-lg">
              {actions.map((a) => (
                <button
                  key={a.key}
                  type="button"
                  className="flex min-h-11 items-center gap-3 rounded-md px-3 text-left text-sm hover:bg-secondary"
                  onClick={() => {
                    setMenuOpen(false);
                    a.onClick();
                  }}
                >
                  <a.icon aria-hidden="true" className="size-4 text-primary" strokeWidth={1.75} />
                  {a.label}
                </button>
              ))}
              {nav.kind === 'pages' ? (
                <div className="mt-1 flex items-center justify-between rounded-md bg-secondary px-2 py-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t('books.reader.zoomOut')}
                    onClick={() => nav.onZoom(-0.2)}
                  >
                    <ZoomOut aria-hidden="true" strokeWidth={1.75} />
                  </Button>
                  <span className="text-xs tabular-nums">
                    {formatPercent(nav.zoom * 100, i18n.language)}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t('books.reader.zoomIn')}
                    onClick={() => nav.onZoom(0.2)}
                  >
                    <ZoomIn aria-hidden="true" strokeWidth={1.75} />
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
