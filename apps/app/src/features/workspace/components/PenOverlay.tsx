import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import {
  bendNode,
  handleAt,
  insertNode,
  isSmooth,
  moveHandle,
  moveNode,
  nearestSpot,
  nodeAt,
  pathData,
  pulled,
  removeNode,
  type NodeRef,
  type PathLoop,
  type PathNode,
  type Side,
} from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import { Spline, Trash2, Undo2 } from 'lucide-react';
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { useTranslation } from 'react-i18next';
import { toBoard, toScreen, useCamera, type Camera, type Point } from '../lib/use-camera';

type Api = RefObject<ExcalidrawImperativeAPI | null>;

/** Jarak di layar yang masih dianggap mengenai titik; jari butuh lebih lebar. */
const reachOf = (e: PointerEvent) => (e.pointerType === 'touch' ? 22 : 10);
/** Geseran sekecil ini masih ketukan. */
const TAP = 4;
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Dengan Shift: mendatar, tegak, atau miring 45 derajat. */
function squared(from: Point, to: Point): Point {
  const angle =
    Math.round(Math.atan2(to.y - from.y, to.x - from.x) / (Math.PI / 4)) * (Math.PI / 4);
  const length = gap(from, to);
  return { x: from.x + Math.cos(angle) * length, y: from.y + Math.sin(angle) * length };
}

const onScreen = (loops: readonly PathLoop[], camera: Camera): string =>
  pathData(
    loops.map((loop) => ({
      ...loop,
      nodes: loop.nodes.map((n) => ({
        ...toScreen(n, camera),
        in: n.in && { x: n.in.x * camera.zoom, y: n.in.y * camera.zoom },
        out: n.out && { x: n.out.x * camera.zoom, y: n.out.y * camera.zoom },
      })),
    })),
  );

/** Tombol papan ketik selama alat ini aktif; huruf lain tidak boleh mengganti alat Excalidraw. */
function useKeys(handle: (key: string, event: KeyboardEvent) => boolean) {
  const run = useEffectEvent((e: KeyboardEvent) => {
    // Urungkan yang diteruskan ke Excalidraw lewat sini lagi.
    if (!e.isTrusted) return;
    const target = e.target instanceof HTMLElement ? e.target : null;
    if (target?.closest('input, textarea, select, [role=dialog]')) return;
    const onButton = target?.closest('button') !== null && (e.key === 'Enter' || e.key === ' ');
    if (onButton) return;
    const plain =
      !e.ctrlKey && !e.metaKey && !e.altKey && (e.key.length === 1 || e.key === 'Delete');
    const done = handle(e.key, e);
    if (done) e.preventDefault();
    if (done || plain) e.stopImmediatePropagation();
  });
  useEffect(() => {
    const listen = (e: KeyboardEvent) => run(e);
    window.addEventListener('keydown', listen, { capture: true });
    return () => window.removeEventListener('keydown', listen, { capture: true });
  }, []);
}

/** Lapisan di atas kanvas dengan bilah di tempat bilah alat Excalidraw. */
function Surface({
  root,
  hint,
  actions,
  children,
  ...pointer
}: {
  root: RefObject<HTMLDivElement | null>;
  hint: string;
  actions: ReactNode;
  children: ReactNode;
} & Pick<
  React.ComponentProps<'div'>,
  'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel' | 'onPointerLeave'
>) {
  const { t } = useTranslation();
  // Roda tetikus tetap menggeser dan memperbesar kanvas di bawahnya.
  useEffect(() => {
    const surface = root.current;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      surface?.parentElement
        ?.querySelector('.excalidraw canvas.interactive')
        ?.dispatchEvent(new WheelEvent('wheel', e));
    };
    surface?.addEventListener('wheel', onWheel, { passive: false });
    return () => surface?.removeEventListener('wheel', onWheel);
  }, [root]);
  return (
    <>
      <div
        ref={root}
        data-pen-surface
        className="absolute inset-0 z-2 cursor-crosshair touch-none overflow-hidden text-sky select-none"
        {...pointer}
      >
        {children}
      </div>
      <div
        role="toolbar"
        aria-label={t('workspace.pen.button')}
        // Fokus tetap di kanvas setelah tombolnya diketuk.
        onPointerDown={(e) => e.preventDefault()}
        className="absolute inset-x-3 top-3 z-4 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-lg border bg-card px-3 py-2 shadow-sm"
      >
        <p className="text-center text-xs text-muted-foreground sm:max-w-72 sm:text-left">{hint}</p>
        <div className="flex items-center gap-1.5">{actions}</div>
      </div>
    </>
  );
}

const Tool = ({
  label,
  icon,
  ...props
}: { label: string; icon: ReactNode } & React.ComponentProps<typeof Button>) => (
  <Button
    variant="outline"
    size="icon"
    aria-label={label}
    title={label}
    className="size-9 pointer-coarse:size-11"
    {...props}
  >
    {icon}
  </Button>
);

function useSpot(root: RefObject<HTMLDivElement | null>) {
  return (e: PointerEvent): Point => {
    const bounds = root.current?.getBoundingClientRect();
    return { x: e.clientX - (bounds?.left ?? 0), y: e.clientY - (bounds?.top ?? 0) };
  };
}

/** Alat Pena (06 §4.11): ketuk untuk titik, tarik untuk lengkungan, ketuk titik awal untuk menutup. */
export function PenDraw({
  api,
  onDone,
}: {
  api: Api;
  /** `null` = dibatalkan. */
  onDone: (loop: PathLoop | null) => void;
}) {
  const { t } = useTranslation();
  const root = useRef<HTMLDivElement>(null);
  const spotOf = useSpot(root);
  const camera = useCamera(api);
  const [nodes, setNodes] = useState<PathNode[]>([]);
  const [hover, setHover] = useState<Point | null>(null);
  const [press, setPress] = useState<{ start: Point; kind: 'add' | 'close' | 'end' } | null>(null);

  const [first, second] = nodes;
  const last = nodes.at(-1);
  const finish = (closed: boolean, list = nodes) =>
    onDone(list.length > 1 ? { closed, nodes: list } : null);
  const back = () => setNodes(nodes.slice(0, -1));

  useKeys((key, e) => {
    if (key === 'Enter' || key === 'Escape') finish(false);
    else if (key === 'Backspace' || key === 'Delete') back();
    else if (key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey)) back();
    else return false;
    return true;
  });

  const at = (e: PointerEvent, from: Point | undefined) => {
    const p = toBoard(spotOf(e), camera);
    return e.shiftKey && from ? squared(from, p) : p;
  };
  const meets = (e: PointerEvent, n: Point | undefined) =>
    n !== undefined && gap(toScreen(n, camera), spotOf(e)) <= reachOf(e);
  const closing = Boolean(
    first && second && hover && gap(toScreen(first, camera), toScreen(hover, camera)) <= 12,
  );
  const trail: PathLoop | null =
    last && hover && !press
      ? {
          closed: false,
          nodes: [last, closing && first ? first : { ...hover, in: null, out: null }],
        }
      : null;

  return (
    <Surface
      root={root}
      hint={t(nodes.length < 2 ? 'workspace.pen.start' : 'workspace.pen.next')}
      onPointerDown={(e) => {
        if (e.button !== 0 || !e.isPrimary || press) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const start = spotOf(e);
        if (second && meets(e, first)) setPress({ start, kind: 'close' });
        else if (second && meets(e, last)) setPress({ start, kind: 'end' });
        else {
          setPress({ start, kind: 'add' });
          setNodes([...nodes, { ...at(e, last), in: null, out: null }]);
        }
      }}
      onPointerMove={(e) => {
        if (!e.isPrimary) return;
        const from = press?.kind === 'close' ? first : last;
        if (!press) setHover(e.pointerType === 'touch' ? null : at(e, last));
        else if (from && press.kind !== 'end' && gap(press.start, spotOf(e)) > TAP) {
          const bent = pulled(from, at(e, from));
          setNodes(
            press.kind === 'close'
              ? // Lengkungan penutupnya masuk ke titik awal; arah keluarnya sudah digambar.
                [{ ...from, in: bent.in }, ...nodes.slice(1)]
              : [...nodes.slice(0, -1), bent],
          );
        }
      }}
      onPointerUp={(e) => {
        if (!e.isPrimary) return;
        setPress(null);
        if (press?.kind === 'close') finish(true);
        else if (press?.kind === 'end') finish(false);
      }}
      onPointerCancel={() => setPress(null)}
      onPointerLeave={() => setHover(null)}
      actions={
        <>
          <Tool
            label={t('workspace.pen.back')}
            icon={<Undo2 aria-hidden="true" strokeWidth={1.75} />}
            disabled={nodes.length === 0}
            onClick={back}
          />
          <Button variant="ghost" size="sm" onClick={() => onDone(null)}>
            {t('workspace.pen.cancel')}
          </Button>
          <Button size="sm" disabled={!second} onClick={() => finish(false)}>
            {t('workspace.pen.done')}
          </Button>
        </>
      }
    >
      <svg aria-hidden="true" className="size-full">
        <g fill="none" stroke="currentColor" strokeWidth="2">
          <path d={onScreen([{ closed: false, nodes }], camera)} />
          {trail ? <path d={onScreen([trail], camera)} strokeWidth="1.5" opacity="0.6" /> : null}
        </g>
        {press && last ? <Handles node={last} camera={camera} /> : null}
        {nodes.map((n, i) => {
          const p = toScreen(n, camera);
          return (
            <circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={i === 0 && (closing || press?.kind === 'close') ? 7 : 4.5}
              className="fill-card stroke-current"
              strokeWidth="2"
            />
          );
        })}
      </svg>
    </Surface>
  );
}

/** Tempat menarik kedua pegangan; lebih lebar daripada gambarnya, supaya mudah kena jari. */
function Grips({
  node,
  camera,
  onGrab,
}: {
  node: PathNode;
  camera: Camera;
  onGrab: (e: PointerEvent, side: Side) => void;
}) {
  const { t } = useTranslation();
  return (['in', 'out'] as const).map((side) => {
    const handle = handleAt(node, side);
    const p = handle && toScreen(handle, camera);
    return p ? (
      <button
        key={side}
        type="button"
        // Lewat papan ketik, lengkungannya diatur dari tombol di bilah.
        tabIndex={-1}
        aria-label={t(`workspace.pen.handle.${side}`)}
        onPointerDown={(e) => onGrab(e, side)}
        style={{ left: p.x, top: p.y }}
        className="absolute size-5 -translate-1/2 cursor-move touch-none pointer-coarse:size-9"
      />
    ) : null;
  });
}

/** Garis dari titik ke kedua pegangannya. */
function Handles({ node, camera }: { node: PathNode; camera: Camera }) {
  const from = toScreen(node, camera);
  return (['in', 'out'] as const).map((side) => {
    const handle = handleAt(node, side);
    const to = handle && toScreen(handle, camera);
    return to ? (
      <g key={side}>
        <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="currentColor" strokeWidth="1" />
        <circle cx={to.x} cy={to.y} r="3.5" fill="currentColor" />
      </g>
    ) : null;
  });
}

type Drag = { start: Point; moved?: boolean } & (
  | {
      kind: 'node';
      ref: NodeRef;
      loops: readonly PathLoop[];
      offset: Point;
      /** Baru ditambahkan di garisnya; disimpan walau tidak ditarik. */
      added?: boolean;
    }
  | { kind: 'handle'; ref: NodeRef; side: Side; loops: readonly PathLoop[] }
  | { kind: 'canvas'; scroll: Point }
);

/** Ubah titik (06 §4.11): setiap perubahan langsung masuk ke papan, jadi Urungkan tetap biasa. */
export function PathEdit({
  api,
  loops: saved,
  onChange,
  onUndo,
  onClose,
}: {
  api: Api;
  loops: PathLoop[];
  onChange: (loops: PathLoop[]) => void;
  /** Urungkan atau ulangi, dari mana pun fokusnya. */
  onUndo: (event: KeyboardEvent) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const root = useRef<HTMLDivElement>(null);
  const spotOf = useSpot(root);
  const camera = useCamera(api);
  const [chosen, setChosen] = useState<NodeRef | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  /** Dipakai sampai papan menampilkan perubahannya, supaya garisnya tidak meloncat balik. */
  const [draft, setDraft] = useState<{ loops: PathLoop[]; over: PathLoop[] } | null>(null);
  const loops = draft?.over === saved ? draft.loops : saved;
  const node = chosen ? nodeAt(loops, chosen) : undefined;
  const shorter = chosen && node ? removeNode(loops, chosen) : null;

  const show = (next: PathLoop[]) => setDraft({ loops: next, over: saved });
  const commit = (next: PathLoop[]) => {
    show(next);
    onChange(next);
  };
  const remove = () => {
    if (!shorter) return;
    setChosen(null);
    commit(shorter);
  };
  const bend = (ref: NodeRef) => {
    setChosen(ref);
    commit(bendNode(loops, ref));
  };

  useKeys((key, e) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
      key
    ];
    if (key === 'Enter' || key === 'Escape') onClose();
    else if ((e.ctrlKey || e.metaKey) && /^[yz]$/i.test(key)) onUndo(e);
    else if (key === 'Backspace' || key === 'Delete') remove();
    else if (step) {
      const by = e.shiftKey ? 10 : 1;
      if (chosen && node)
        commit(
          moveNode(loops, chosen, {
            x: node.x + (step[0] ?? 0) * by,
            y: node.y + (step[1] ?? 0) * by,
          }),
        );
    } else return false;
    return true;
  });

  const grab = (e: PointerEvent, next: Drag) => {
    // Jari kedua yang ikut menempel tidak mengambil alih tarikan.
    if (e.button !== 0 || !e.isPrimary) return;
    // Fokus tetap di kanvas, tempat Excalidraw mendengar urungkan.
    e.preventDefault();
    e.stopPropagation();
    root.current?.setPointerCapture(e.pointerId);
    setDrag(next);
  };
  const follow = (e: PointerEvent): PathLoop[] | null => {
    if (!drag) return null;
    const spot = spotOf(e);
    if (drag.kind === 'canvas') return null;
    if (drag.kind === 'handle')
      return moveHandle(drag.loops, drag.ref, drag.side, toBoard(spot, camera), e.altKey);
    const from = nodeAt(drag.loops, drag.ref);
    const to = toBoard({ x: spot.x + drag.offset.x, y: spot.y + drag.offset.y }, camera);
    return moveNode(drag.loops, drag.ref, e.shiftKey && from ? squared(from, to) : to);
  };

  const outline = onScreen(loops, camera);
  return (
    <Surface
      root={root}
      hint={t(node ? 'workspace.pen.editNode' : 'workspace.pen.edit')}
      onPointerDown={(e) => {
        const state = api.current?.getAppState();
        if (state)
          grab(e, {
            kind: 'canvas',
            start: spotOf(e),
            scroll: { x: state.scrollX, y: state.scrollY },
          });
      }}
      onPointerMove={(e) => {
        if (!drag || !e.isPrimary) return;
        const spot = spotOf(e);
        if (!drag.moved) {
          if (gap(drag.start, spot) <= TAP) return;
          setDrag({ ...drag, moved: true });
        }
        if (drag.kind === 'canvas') {
          api.current?.updateScene({
            appState: {
              scrollX: drag.scroll.x + (spot.x - drag.start.x) / camera.zoom,
              scrollY: drag.scroll.y + (spot.y - drag.start.y) / camera.zoom,
            },
          });
          return;
        }
        const next = follow(e);
        if (next) show(next);
      }}
      onPointerUp={(e) => {
        if (!e.isPrimary) return;
        setDrag(null);
        if (!drag) return;
        if (drag.kind === 'canvas') {
          if (drag.moved) return;
          if (chosen) setChosen(null);
          else onClose();
          return;
        }
        const next = drag.moved ? follow(e) : null;
        if (next) commit(next);
        else if (drag.kind === 'node' && drag.added) commit([...drag.loops]);
      }}
      onPointerCancel={() => {
        setDrag(null);
        setDraft(null);
      }}
      actions={
        <>
          <Tool
            label={t(node && isSmooth(node) ? 'workspace.pen.straighten' : 'workspace.pen.bend')}
            icon={<Spline aria-hidden="true" strokeWidth={1.75} />}
            aria-pressed={node ? isSmooth(node) : false}
            className="size-9 aria-pressed:bg-secondary pointer-coarse:size-11"
            disabled={!node}
            onClick={() => chosen && bend(chosen)}
          />
          <Tool
            label={t('workspace.pen.remove')}
            icon={<Trash2 aria-hidden="true" strokeWidth={1.75} />}
            disabled={!shorter}
            onClick={remove}
          />
          <Button size="sm" onClick={onClose}>
            {t('workspace.pen.done')}
          </Button>
        </>
      }
    >
      <svg aria-hidden="true" className="size-full">
        <path d={outline} fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path
          d={outline}
          data-pen-line
          fill="none"
          stroke="transparent"
          strokeWidth="18"
          pointerEvents="stroke"
          className="cursor-copy"
          onPointerDown={(e) => {
            const spot = nearestSpot(loops, toBoard(spotOf(e), camera));
            if (!spot || !e.isPrimary) return;
            const added = insertNode(loops, spot);
            setChosen(added.at);
            show(added.loops);
            grab(e, {
              kind: 'node',
              ref: added.at,
              loops: added.loops,
              offset: { x: 0, y: 0 },
              start: spotOf(e),
              added: true,
            });
          }}
        />
        {node ? <Handles node={node} camera={camera} /> : null}
      </svg>
      {loops.flatMap((loop, i) =>
        loop.nodes.map((n, j) => {
          const p = toScreen(n, camera);
          const ref = { loop: i, node: j };
          const on = chosen?.loop === i && chosen.node === j;
          return (
            <button
              key={`${String(i)}-${String(j)}`}
              type="button"
              aria-label={t('workspace.pen.node', { n: j + 1 })}
              aria-pressed={on}
              onFocus={() => setChosen(ref)}
              onPointerDown={(e) => {
                if (!e.isPrimary) return;
                setChosen(ref);
                const spot = spotOf(e);
                const offset = { x: p.x - spot.x, y: p.y - spot.y };
                grab(e, { kind: 'node', ref, loops, offset, start: spot });
              }}
              onDoubleClick={() => bend(ref)}
              style={{ left: p.x, top: p.y }}
              className="group absolute grid size-5 -translate-1/2 cursor-move touch-none place-items-center outline-none pointer-coarse:size-9"
            >
              <span
                className={cn(
                  'size-2.5 border-2 border-current bg-card group-focus-visible:ring-2 group-focus-visible:ring-ring',
                  n.in || n.out ? 'rounded-full' : 'rounded-[1px]',
                  on && 'size-3 bg-current',
                )}
              />
            </button>
          );
        }),
      )}
      {node && chosen ? (
        <Grips
          node={node}
          camera={camera}
          onGrab={(e, side) =>
            grab(e, { kind: 'handle', ref: chosen, side, loops, start: spotOf(e) })
          }
        />
      ) : null}
    </Surface>
  );
}
