import { Button, cn } from '@lazy-breaker/ui';
import {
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
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { ReaderSessionStatus } from '../lib/use-reading-session';

export interface ReaderToolbarProps {
  title: string;
  page: number;
  total: number;
  scale: number;
  hidden: boolean;
  bookmarked: boolean;
  showHighlights: boolean;
  fullscreen: boolean;
  session: ReaderSessionStatus;
  onGoTo: (page: number) => void;
  onZoom: (delta: number) => void;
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
  const { t } = useTranslation();
  const [menuOpen, setMenuOpenState] = useState(false);
  const setMenuOpen = (open: boolean) => {
    setMenuOpenState(open);
    props.onMenuOpenChange?.(open);
  };
  const [pageInput, setPageInput] = useState('');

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
    {
      key: 'fullscreen',
      icon: props.fullscreen ? Minimize : Maximize,
      label: props.fullscreen ? t('books.reader.exitFullscreen') : t('books.reader.fullscreen'),
      onClick: props.onToggleFullscreen,
    },
  ];

  function submitPage(event: SyntheticEvent) {
    event.preventDefault();
    const page = Number(pageInput);
    if (Number.isInteger(page) && page >= 1 && page <= props.total) props.onGoTo(page);
    setPageInput('');
  }

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 border-b bg-background/95 pt-[env(safe-area-inset-top)] shadow-sm backdrop-blur transition-all duration-300',
        props.hidden && '-translate-y-full opacity-0 pointer-events-none',
      )}
    >
      <div className="flex items-center gap-1 px-2 py-1">
        <Button asChild variant="ghost" size="icon">
          <Link to="/books" aria-label={t('common.back')}>
            <ArrowLeft aria-hidden="true" strokeWidth={1.75} />
          </Link>
        </Button>
        <h1 className="hidden max-w-xs truncate text-sm font-semibold md:block">{props.title}</h1>

        <div className="mx-auto flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('books.reader.prev')}
            disabled={props.page <= 1}
            onClick={() => props.onGoTo(props.page - 1)}
          >
            <ChevronLeft aria-hidden="true" strokeWidth={1.75} />
          </Button>
          <form onSubmit={submitPage} className="flex items-center gap-1">
            <label className="sr-only" htmlFor="reader-page">
              {t('books.reader.goTo')}
            </label>
            <input
              id="reader-page"
              inputMode="numeric"
              placeholder={String(props.page)}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value.replace(/\D/g, ''))}
              className="h-9 w-12 rounded-md border bg-background text-center text-sm tabular-nums"
            />
            <span className="text-sm tabular-nums text-muted-foreground">
              / {props.total || '–'}
            </span>
          </form>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('books.reader.next')}
            disabled={props.page >= props.total}
            onClick={() => props.onGoTo(props.page + 1)}
          >
            <ChevronRight aria-hidden="true" strokeWidth={1.75} />
          </Button>
        </div>

        <span
          role="status"
          className={cn(
            'hidden size-2.5 shrink-0 rounded-full sm:block',
            props.session === 'running'
              ? 'bg-green-500'
              : props.session === 'paused'
                ? 'bg-amber-500'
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

        <div className="hidden items-center gap-0.5 lg:flex">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('books.reader.zoomOut')}
            onClick={() => props.onZoom(-0.2)}
          >
            <ZoomOut aria-hidden="true" strokeWidth={1.75} />
          </Button>
          <span className="w-12 text-center text-xs tabular-nums">
            {Math.round(props.scale * 100)}%
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('books.reader.zoomIn')}
            onClick={() => props.onZoom(0.2)}
          >
            <ZoomIn aria-hidden="true" strokeWidth={1.75} />
          </Button>
        </div>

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

        <div className="relative sm:hidden">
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
              <div className="mt-1 flex items-center justify-between rounded-md bg-secondary px-2 py-1">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t('books.reader.zoomOut')}
                  onClick={() => props.onZoom(-0.2)}
                >
                  <ZoomOut aria-hidden="true" strokeWidth={1.75} />
                </Button>
                <span className="text-xs tabular-nums">{Math.round(props.scale * 100)}%</span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t('books.reader.zoomIn')}
                  onClick={() => props.onZoom(0.2)}
                >
                  <ZoomIn aria-hidden="true" strokeWidth={1.75} />
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
