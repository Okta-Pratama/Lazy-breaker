import { frameAt, type PrototypeReading } from '@lazy-breaker/core';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import { useId, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { toBoard, toScreen, useCamera, type Point } from '../lib/use-camera';

/** Lengkung mendatar di kedua ujungnya, seperti gambar yang disetujui. */
const curve = (from: Point, to: Point, way: 1 | -1) => {
  const reach = Math.max(28, Math.abs(to.x - from.x) / 2) * way;
  return `M${String(from.x)} ${String(from.y)}C${String(from.x + reach)} ${String(from.y)} ${String(to.x - reach)} ${String(to.y)} ${String(to.x)} ${String(to.y)}`;
};

/** Panah sambungan di atas kanvas, dan titik biru untuk menariknya ke bingkai tujuan. */
export function PrototypeLinks({
  api,
  reading,
  onConnect,
}: {
  api: RefObject<ExcalidrawImperativeAPI | null>;
  reading: PrototypeReading;
  onConnect: (sourceId: string, frameId: string) => void;
}) {
  const { t } = useTranslation();
  const tip = useId();
  const root = useRef<HTMLDivElement>(null);
  const camera = useCamera(api);
  const [pull, setPull] = useState<{ at: Point; over: string | null } | null>(null);

  const place = (box: { x: number; y: number; width: number; height: number }) => ({
    ...toScreen(box, camera),
    width: box.width * camera.zoom,
    height: box.height * camera.zoom,
  });

  const { source } = reading;
  const from = source && place(source.box);
  const dot = from && { x: from.x + from.width, y: from.y + from.height / 2 };
  const over = pull?.over ? reading.frames.find((f) => f.id === pull.over) : undefined;
  const overBox = over && place(over.box);

  const follow = (e: PointerEvent): { at: Point; over: string | null } | null => {
    const bounds = root.current?.getBoundingClientRect();
    if (!bounds || !source) return null;
    const at = { x: e.clientX - bounds.left, y: e.clientY - bounds.top };
    const frame = frameAt(api.current?.getSceneElements() ?? [], toBoard(at, camera))?.id ?? null;
    return { at, over: frame === source.frame ? null : frame };
  };

  return (
    // Di antara kanvas dan bilah alat Excalidraw; kliknya tetap sampai ke kanvas.
    <div ref={root} className="pointer-events-none absolute inset-0 z-2 overflow-hidden text-sky">
      <svg aria-hidden="true" className="size-full">
        <defs>
          <marker
            id={tip}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M1 1l8 4-8 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </marker>
        </defs>
        {reading.arrows.map((arrow) => {
          const [a, b] = [place(arrow.from), place(arrow.to)];
          const forward = b.x + b.width / 2 >= a.x + a.width / 2;
          const chosen = arrow.id === source?.id;
          if (chosen && pull) return null;
          return (
            <path
              key={arrow.id}
              data-prototype-link={arrow.id}
              d={curve(
                { x: forward ? a.x + a.width : a.x, y: a.y + a.height / 2 },
                { x: forward ? b.x - 3 : b.x + b.width + 3, y: b.y + Math.min(b.height / 2, 96) },
                forward ? 1 : -1,
              )}
              fill="none"
              stroke="currentColor"
              strokeWidth={chosen ? 2 : 1.5}
              opacity={chosen || !source ? 1 : 0.45}
              markerEnd={`url(#${tip})`}
            />
          );
        })}
        {pull && dot ? (
          <path
            d={curve(dot, pull.at, pull.at.x >= dot.x ? 1 : -1)}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            markerEnd={`url(#${tip})`}
          />
        ) : null}
        {overBox ? (
          <rect
            {...overBox}
            rx="6"
            fill="currentColor"
            fillOpacity="0.08"
            stroke="currentColor"
            strokeWidth="2"
          />
        ) : null}
      </svg>
      {source && dot && reading.frames.length > 1 ? (
        <button
          type="button"
          // Lewat papan ketik, tujuannya dipilih di panel.
          tabIndex={-1}
          aria-label={t('workspace.prototype.dot')}
          title={t('workspace.prototype.dot')}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            setPull(follow(e));
          }}
          onPointerMove={(e) => {
            if (pull) setPull(follow(e));
          }}
          onPointerUp={(e) => {
            const target = pull && follow(e)?.over;
            setPull(null);
            if (target) onConnect(source.id, target);
          }}
          onPointerCancel={() => setPull(null)}
          style={{ left: dot.x, top: dot.y }}
          className="pointer-events-auto absolute grid size-7 -translate-1/2 cursor-crosshair touch-none place-items-center pointer-coarse:size-11"
        >
          <span className="size-3.5 rounded-full border-2 border-current bg-card" />
        </button>
      ) : null}
    </div>
  );
}
