import { LINE, placeBox, resizeBox, TEXT_X, type KnownBox, type Rect } from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import { Copy, ExternalLink, GripVertical, Move, Palette, Trash2 } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { sameBox, useBook } from '../lib/book-context';

const HOLD_MS = 350;
/** Jari yang bergeser lebih dari ini sebelum waktunya berarti menggulir, bukan menahan. */
const SLOP = 8;

export interface FrameChange {
  x: number;
  y: number;
  w: number;
  h?: number;
}

/**
 * Letak satu kotak di halaman beserta cara memindahkannya: tahan lalu geser (sentuh), pegangan di
 * kiri saat ditunjuk (mouse), atau tombol panah setelah dipilih (keyboard).
 */
export function BoxFrame({
  pageId,
  box,
  others,
  onFrame,
  onDuplicate,
  onColor,
  onRemove,
  openHref,
  children,
}: {
  pageId: string;
  box: Exclude<KnownBox, { kind: 'ink' }> | (FrameChange & { id: string; kind: 'text' });
  /** Kotak lain di halaman ini, tempat menempel saat digeser. */
  others: readonly Rect[];
  onFrame: (frame: FrameChange) => void;
  onDuplicate: () => void;
  onColor?: () => void;
  onRemove: () => void;
  openHref?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const book = useBook();
  const ref = { pageId, boxId: box.id };
  const selected = book.canWrite && sameBox(book.selected, ref);
  const node = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState<(FrameChange & { guideX: number | null }) | null>(null);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const height = 'h' in box ? box.h : undefined;
  const shown = live ?? { x: box.x, y: box.y, w: box.w, h: height };

  /** Ikuti jari atau mouse sampai dilepas. */
  function track(start: { x: number; y: number }, kind: 'move' | 'width') {
    const rect = { x: box.x, y: box.y, w: box.w, h: height ?? node.current?.offsetHeight ?? LINE };
    let next: FrameChange | null = null;
    const move = (e: PointerEvent) => {
      const dx = (e.clientX - start.x) / book.scale;
      const dy = (e.clientY - start.y) / book.scale;
      if (next === null && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 3) return;
      if (kind === 'move') {
        const { guideX, ...at } = placeBox({ ...rect, x: rect.x + dx, y: rect.y + dy }, others);
        next = { ...at, w: rect.w, h: height };
        setLive({ ...next, guideX });
      } else {
        const w = resizeBox({ x: rect.x, w: rect.w + dx }, others);
        // Gambar tidak boleh gepeng.
        next = { x: rect.x, y: rect.y, w, h: height && Math.round((height * w) / rect.w) };
        setLive({ ...next, guideX: null });
      }
    };
    // Selama digeser halamannya tidak ikut tergulir.
    const hold = (e: TouchEvent) => e.preventDefault();
    const end = () => {
      stop.current?.();
      setLive(null);
      if (next) onFrame(next);
    };
    stop.current = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      window.removeEventListener('touchmove', hold);
      stop.current = null;
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    window.addEventListener('touchmove', hold, { passive: false });
  }

  function onHold(e: ReactPointerEvent) {
    if (!book.canWrite || book.pen !== null || e.pointerType === 'mouse' || !e.isPrimary) return;
    // Di kotak yang sedang ditulis, tahan berarti memilih kata seperti biasa.
    if (sameBox(book.active, ref) || (e.target as HTMLElement).closest('[data-box-control]'))
      return;
    const start = { x: e.clientX, y: e.clientY };
    const cancel = () => {
      clearTimeout(timer);
      window.removeEventListener('pointermove', moved);
      window.removeEventListener('pointerup', cancel);
      window.removeEventListener('pointercancel', cancel);
    };
    const moved = (m: PointerEvent) => {
      if (Math.hypot(m.clientX - start.x, m.clientY - start.y) > SLOP) cancel();
    };
    const timer = setTimeout(() => {
      cancel();
      book.select(ref);
      track(start, 'move');
    }, HOLD_MS);
    window.addEventListener('pointermove', moved);
    window.addEventListener('pointerup', cancel);
    window.addEventListener('pointercancel', cancel);
  }

  function grab(e: ReactPointerEvent, kind: 'move' | 'width') {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    if (!selected) book.select(ref);
    track({ x: e.clientX, y: e.clientY }, kind);
  }

  function onKeyDown(e: KeyboardEvent) {
    const steps: Record<string, [number, number]> = {
      ArrowLeft: [-4, 0],
      ArrowRight: [4, 0],
      ArrowUp: [0, -LINE],
      ArrowDown: [0, LINE],
    };
    const step = steps[e.key];
    if (step) {
      const h = height ?? node.current?.offsetHeight ?? LINE;
      const { x, y } = placeBox({ x: box.x + step[0], y: box.y + step[1], w: box.w, h }, []);
      // Dekat tepi tulisan `placeBox` menarik balik; langkah kecil harus tetap terasa.
      onFrame({ x: step[0] ? Math.max(0, box.x + step[0]) : x, y, w: box.w, h: height });
    } else if (e.key === 'Delete' || e.key === 'Backspace') onRemove();
    else if (e.key === 'Escape') book.select(null);
    else return;
    e.preventDefault();
  }

  const inverse = 1 / book.scale;
  const barBelow = shown.y * book.scale < 60;
  return (
    <>
      {live && kindGuide(live, box.y)}
      <div
        ref={node}
        data-box={box.id}
        onPointerDown={onHold}
        onContextMenu={(e) => {
          if (book.touch && book.canWrite && !sameBox(book.active, ref)) e.preventDefault();
        }}
        onClick={(e) => {
          if (box.kind === 'text' || !book.canWrite || book.pen !== null) return;
          e.stopPropagation();
          book.select(ref);
        }}
        className={cn(
          'group/box absolute',
          selected && 'rounded-md outline-2 outline-offset-4 outline-sky',
          live && 'z-20 opacity-90',
          selected && 'z-20',
        )}
        style={{ left: shown.x, top: shown.y, width: shown.w, height: shown.h }}
      >
        {children}
        {book.canWrite && !book.touch && !selected && book.pen === null ? (
          <button
            type="button"
            data-box-control
            aria-label={t('notebooks.box.select')}
            onPointerDown={(e) => grab(e, 'move')}
            onClick={(e) => {
              e.stopPropagation();
              book.select(ref);
            }}
            className="absolute top-0 -left-6 flex h-7 w-5 cursor-grab touch-none items-center justify-center rounded-sm text-muted-foreground opacity-0 outline-none group-hover/box:opacity-100 hover:bg-secondary focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <GripVertical aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </button>
        ) : null}
        {selected ? (
          <>
            <div
              data-box-control
              role="toolbar"
              aria-label={t('notebooks.box.actions')}
              onKeyDown={onKeyDown}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                'absolute flex rounded-lg bg-[#343434] p-1 text-white shadow-lg',
                shown.x + 100 > 240 ? 'right-0 origin-bottom-right' : 'left-0 origin-bottom-left',
                barBelow ? 'top-full mt-3 origin-top-left' : 'bottom-full mb-3',
                live && 'invisible',
              )}
              style={{ transform: `scale(${inverse})` }}
            >
              <BarButton
                autoFocus
                label={t('notebooks.box.move')}
                onPointerDown={(e) => grab(e, 'move')}
                className="cursor-grab touch-none"
              >
                <Move aria-hidden="true" strokeWidth={1.75} />
              </BarButton>
              <BarButton label={t('notebooks.box.copy')} onClick={onDuplicate}>
                <Copy aria-hidden="true" strokeWidth={1.75} />
              </BarButton>
              {onColor ? (
                <BarButton label={t('notebooks.box.color')} onClick={onColor}>
                  <Palette aria-hidden="true" strokeWidth={1.75} />
                </BarButton>
              ) : null}
              {openHref ? (
                <Button
                  asChild
                  size="icon"
                  variant="ghost"
                  className="text-white hover:bg-white/15 hover:text-white"
                >
                  <Link to={openHref} aria-label={t('notebooks.box.openBoard')}>
                    <ExternalLink aria-hidden="true" strokeWidth={1.75} />
                  </Link>
                </Button>
              ) : null}
              <BarButton label={t('notebooks.box.remove')} onClick={onRemove}>
                <Trash2 aria-hidden="true" strokeWidth={1.75} />
              </BarButton>
            </div>
            <span
              data-box-control
              aria-hidden="true"
              onPointerDown={(e) => grab(e, 'width')}
              onClick={(e) => e.stopPropagation()}
              className="absolute top-1/2 -right-5 flex h-11 w-8 -translate-y-1/2 cursor-ew-resize touch-none items-center justify-center"
            >
              <span className="h-5 w-2 rounded-full bg-sky" />
            </span>
          </>
        ) : null}
      </div>
    </>
  );
}

function kindGuide(live: FrameChange & { guideX: number | null }, startY: number) {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-sky"
        style={{ top: live.y, opacity: live.y === startY ? 0.4 : 1 }}
      />
      {live.guideX !== null && live.guideX !== TEXT_X ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 z-10 border-l border-dashed border-sky"
          style={{ left: live.guideX }}
        />
      ) : null}
    </>
  );
}

function BarButton({
  label,
  className,
  children,
  ...props
}: {
  label: string;
  className?: string;
  children: ReactNode;
  autoFocus?: boolean;
  onClick?: () => void;
  onPointerDown?: (e: ReactPointerEvent) => void;
}) {
  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      aria-label={label}
      title={label}
      className={cn('text-white hover:bg-white/15 hover:text-white', className)}
      {...props}
    >
      {children}
    </Button>
  );
}
