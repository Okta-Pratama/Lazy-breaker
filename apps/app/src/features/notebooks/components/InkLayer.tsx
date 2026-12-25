import {
  encodeStroke,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  strokeHit,
  strokePath,
  type BoxOf,
} from '@lazy-breaker/core';
import { useRef, useState, type PointerEvent } from 'react';
import { freshId } from '../lib/actions';
import { useBook } from '../lib/book-context';

const ERASER = 10;
const STROKE = { ink: 'var(--foreground)', sky: 'var(--sky)' } as const;

/**
 * Coretan tangan di atas halaman. Tiap goresan disimpan sebagai kotak sendiri, jadi dua orang yang
 * mencoret halaman yang sama tidak saling menimpa.
 */
export function InkLayer({ pageId, strokes }: { pageId: string; strokes: BoxOf<'ink'>[] }) {
  const { pen, session, scale, full } = useBook();
  const [points, setPoints] = useState<number[] | null>(null);
  const [erased, setErased] = useState<ReadonlySet<string>>(new Set());
  const drawing = useRef<number[]>([]);

  if (pen === null && strokes.length === 0) return null;

  const at = (e: { clientX: number; clientY: number }, target: Element) => {
    const rect = target.getBoundingClientRect();
    return [(e.clientX - rect.left) / scale, (e.clientY - rect.top) / scale] as const;
  };
  const erase = (x: number, y: number) =>
    setErased((prev) => {
      const hit = strokes.filter((s) => !prev.has(s.id) && strokeHit(s.points, x, y, ERASER));
      return hit.length > 0 ? new Set([...prev, ...hit.map((s) => s.id)]) : prev;
    });

  function onPointerDown(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = at(e, e.currentTarget);
    if (pen === 'erase') erase(x, y);
    drawing.current = [x, y];
    setPoints([x, y]);
  }
  function onPointerMove(e: PointerEvent<SVGSVGElement>) {
    if (points === null || !e.isPrimary) return;
    // Titik di antara dua gambar layar ikut dicatat supaya tulisan cepat tidak patah.
    const native = e.nativeEvent;
    const events = native.getCoalescedEvents().length > 0 ? native.getCoalescedEvents() : [native];
    for (const event of events) {
      const [x, y] = at(event, e.currentTarget);
      if (pen === 'erase') erase(x, y);
      drawing.current.push(x, y);
    }
    setPoints([...drawing.current]);
  }
  function finish(cancelled: boolean) {
    if (points === null) return;
    setPoints(null);
    if (pen === 'erase') {
      if (erased.size > 0) session.change([...erased].map((id) => ({ pageId, id, box: null })));
      setErased(new Set());
      return;
    }
    if (cancelled || pen === null) return;
    const id = freshId();
    const stroke = {
      id,
      kind: 'ink',
      x: 0,
      y: 0,
      color: pen,
      points: encodeStroke(drawing.current),
    };
    if (!session.change([{ pageId, id, box: stroke }])) full();
  }

  return (
    <svg
      viewBox={`0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}`}
      className="absolute inset-0 z-10 size-full"
      style={pen ? { touchAction: 'pinch-zoom', cursor: 'crosshair' } : { pointerEvents: 'none' }}
      aria-hidden="true"
      data-ink={pageId}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={() => finish(false)}
      onPointerCancel={() => finish(true)}
      fill="none"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {strokes.map((s) => (
        <path
          key={s.id}
          d={strokePath(s.points)}
          stroke={STROKE[s.color]}
          opacity={erased.has(s.id) ? 0.2 : 1}
        />
      ))}
      {points && pen && pen !== 'erase' ? (
        <path d={strokePath(points)} stroke={STROKE[pen]} />
      ) : null}
    </svg>
  );
}
