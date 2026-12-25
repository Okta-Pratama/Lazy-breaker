import {
  findLayer,
  LAYER_NAME_MAX,
  resolveDrop,
  type DropPosition,
  type Layer,
  type LayerTarget,
} from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import {
  ChevronDown,
  ChevronRight,
  Component,
  Copy,
  Ellipsis,
  Eye,
  EyeOff,
  GripVertical,
  Lock,
  LockOpen,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ancestorsOf, layerIcon, layerName, visibleRows, type LayerRow } from '../lib/layer-view';
import { LayerActions } from './LayerActions';

export interface LayerEdits {
  select: (layer: Layer, parent: Layer | null, byPointer: boolean) => void;
  rename: (id: string, name: string) => void;
  hide: (id: string, hidden: boolean) => void;
  lock: (id: string, locked: boolean) => void;
  move: (id: string, target: LayerTarget) => void;
  remove: (id: string) => void;
}

/** Papan berisi ribuan coretan: daftarnya ditampilkan bertahap supaya tetap ringan. */
const PAGE = 300;

interface Drop {
  overId: string;
  position: DropPosition;
  target: LayerTarget;
}

/** Panel Lapisan (06 §4.4): menempel di kiri pada layar lebar, menutup separuh bawah kanvas di HP. */
export function LayersPanel({
  layers,
  selected,
  components,
  docked,
  edits,
  onClose,
}: {
  layers: Layer[];
  selected: string[];
  /** Komponen induk dan salinannya, menurut id kelompok atau bendanya. */
  components: Record<string, 'main' | 'copy'>;
  docked: boolean;
  edits: LayerEdits;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(
    () => new Set(selected.flatMap((id) => ancestorsOf(layers, id))),
  );
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(docked);
  const [limit, setLimit] = useState(PAGE);
  /** Yang terkunci atau tersembunyi tidak dipilih di kanvas, jadi hanya ditandai di daftar. */
  const [active, setActive] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [acting, setActing] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [drop, setDrop] = useState<Drop | null>(null);
  const list = useRef<HTMLUListElement>(null);

  // Dipilih di kanvas: induknya dibuka supaya barisnya terlihat.
  const selectedKey = selected.join(' ');
  const [shownKey, setShownKey] = useState(selectedKey);
  if (selectedKey !== shownKey) {
    setShownKey(selectedKey);
    // Pilihannya dilepas di kanvas; yang terkunci atau tersembunyi memang tidak pernah terpilih.
    const left = active ? findLayer(layers, active)?.layer : undefined;
    if (left && !left.locked && !left.hidden && !selectedKey) setActive(null);
    const open = selected.slice(0, 20).flatMap((id) => ancestorsOf(layers, id));
    if (open.some((id) => !expanded.has(id))) setExpanded(new Set([...expanded, ...open]));
  }
  const first = selected[0];
  useEffect(() => {
    if (!first) return;
    const rows = list.current?.querySelectorAll<HTMLElement>('[data-layer]') ?? [];
    for (const row of rows) {
      if (row.dataset.layer === first) row.scrollIntoView({ block: 'nearest' });
    }
  }, [first]);

  const label = (layer: Layer) => layerName(layer, (type) => t(`workspace.layers.types.${type}`));
  const marked = new Set(selected.length > 0 ? selected : active ? [active] : []);
  const rows = visibleRows(layers, { expanded, selected: marked, label, query });
  const acted = acting ? findLayer(layers, acting) : null;

  const toggle = (id: string) => {
    const next = new Set(expanded);
    if (!next.delete(id)) next.add(id);
    setExpanded(next);
  };
  const select = (layer: Layer, byPointer: boolean) => {
    setActive(layer.id);
    edits.select(layer, findLayer(layers, layer.id)?.parent ?? null, byPointer);
  };
  const move = (id: string, target: LayerTarget) => {
    if (target.parent) setExpanded(new Set([...expanded, target.parent]));
    edits.move(id, target);
  };
  /** Papan ketik: satu langkah ke atas atau ke bawah di tempat yang sama. */
  const step = (id: string, by: -1 | 1) => {
    const place = findLayer(layers, id);
    if (!place || !place.siblings[place.index + by]) return;
    move(id, {
      parent: place.parent?.id ?? null,
      above: place.siblings[place.index + (by === -1 ? -1 : 2)]?.id ?? null,
    });
  };

  const dragOver = (e: PointerEvent, id: string) => {
    const box = list.current?.getBoundingClientRect();
    if (!box || !list.current) return;
    // Daftar ikut bergulir saat ditarik ke tepinya.
    if (e.clientY < box.top + 24) list.current.scrollTop -= 12;
    else if (e.clientY > box.bottom - 24) list.current.scrollTop += 12;
    const row = document
      .elementFromPoint(box.left + box.width / 2, e.clientY)
      ?.closest<HTMLElement>('[data-layer]');
    const overId = row?.dataset.layer;
    const over = rows.find((r) => r.layer.id === overId);
    if (!row || !overId || !over) {
      setDrop(null);
      return;
    }
    const rect = row.getBoundingClientRect();
    const at = (e.clientY - rect.top) / rect.height;
    const frame = over.layer.kind === 'frame';
    const position: DropPosition =
      at < (frame ? 0.3 : 0.5) ? 'before' : frame && (over.open || at < 0.7) ? 'inside' : 'after';
    const target = resolveDrop(layers, id, overId, position);
    setDrop(target && { overId, position, target });
  };

  const renderRow = (row: LayerRow) => {
    const { layer, depth, open, inside, covered } = row;
    const component = components[layer.groupId ?? layer.id];
    const Icon = component === 'main' ? Component : component ? Copy : layerIcon(layer);
    const name = label(layer);
    /** Lambang komponen induk dan salinannya juga terbaca saat disorot dan oleh pembaca layar. */
    const spoken = component ? `${name}, ${t(`workspace.layers.component.${component}`)}` : name;
    const on = marked.has(layer.id);
    const dim = covered || layer.hidden;
    const line = drop?.overId === layer.id ? drop.position : null;
    // Muncul saat disorot atau dipilih; yang sedang aktif selalu terlihat. `overflow-hidden`:
    // selama lebarnya 0, ikonnya tidak boleh menutupi tombol di sebelahnya.
    const quiet = cn(
      'grid size-7 shrink-0 place-items-center overflow-hidden rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring',
      !on && 'opacity-0 group-hover:opacity-100',
    );
    const icon = 'size-4';
    return (
      <li
        key={layer.id}
        data-layer={layer.id}
        style={{ paddingLeft: Math.min(depth, 8) * 16 + 4 }}
        className={cn(
          'group relative flex items-center rounded-md pr-1 [contain-intrinsic-height:36px] [content-visibility:auto]',
          docked ? 'h-9' : 'h-12',
          on ? 'bg-ring/20' : inside ? 'rounded-none bg-ring/8' : docked && 'hover:bg-secondary',
          line === 'inside' && 'ring-2 ring-ring ring-inset',
          dragging === layer.id && 'opacity-50',
        )}
      >
        {line === 'before' || line === 'after' ? (
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute right-0 left-1 z-10 h-0.5 rounded-full bg-ring',
              line === 'before' ? 'top-0' : 'bottom-0',
            )}
          />
        ) : null}
        {layer.children.length > 0 ? (
          <button
            type="button"
            aria-expanded={open}
            aria-label={t('workspace.layers.contents', { name })}
            onClick={() => toggle(layer.id)}
            className={cn(
              'grid shrink-0 place-items-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
              docked ? 'size-6' : '-ml-2 h-12 w-10',
            )}
          >
            {open ? (
              <ChevronDown aria-hidden="true" strokeWidth={1.75} className={icon} />
            ) : (
              <ChevronRight aria-hidden="true" strokeWidth={1.75} className={icon} />
            )}
          </button>
        ) : (
          <span className={docked ? 'w-6 shrink-0' : 'w-8 shrink-0'} />
        )}
        {renaming === layer.id ? (
          <input
            autoFocus
            aria-label={t('workspace.layers.name')}
            defaultValue={layer.name || name}
            maxLength={LAYER_NAME_MAX}
            onFocus={(e) => e.currentTarget.select()}
            onBlur={(e) => {
              setRenaming(null);
              // Nama bawaan yang tidak diubah tidak disimpan sebagai nama.
              if (e.currentTarget.value !== name) edits.rename(layer.id, e.currentTarget.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
              if (e.key === 'Escape') {
                e.currentTarget.value = name;
                e.currentTarget.blur();
              }
            }}
            className="h-7 min-w-0 flex-1 rounded border bg-background px-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        ) : (
          <button
            type="button"
            aria-pressed={on}
            aria-label={spoken}
            title={spoken}
            onClick={(e) => select(layer, e.detail > 0)}
            onDoubleClick={() => docked && setRenaming(layer.id)}
            onKeyDown={(e) => {
              if (e.key === 'F2' && docked) setRenaming(layer.id);
            }}
            className={cn(
              'flex h-full min-w-0 flex-1 items-center gap-2 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring',
              docked ? 'text-sm' : 'text-base',
              layer.kind === 'frame' && 'font-medium',
              dim && 'text-muted-foreground opacity-70',
            )}
          >
            <Icon
              aria-hidden="true"
              strokeWidth={1.75}
              className="size-4 shrink-0 text-muted-foreground"
            />
            <span className="truncate">{name}</span>
          </button>
        )}
        {docked ? (
          <>
            {query ? null : (
              <button
                type="button"
                aria-label={t('workspace.layers.drag', { name })}
                className={cn(
                  quiet,
                  'cursor-grab touch-none active:cursor-grabbing',
                  !on && 'w-0 group-hover:w-7 focus-visible:w-7',
                )}
                onKeyDown={(e: KeyboardEvent) => {
                  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
                  e.preventDefault();
                  step(layer.id, e.key === 'ArrowUp' ? -1 : 1);
                }}
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDragging(layer.id);
                }}
                onPointerMove={(e) => {
                  if (dragging === layer.id) dragOver(e, layer.id);
                }}
                onPointerUp={() => {
                  if (dragging === layer.id && drop) move(layer.id, drop.target);
                  setDragging(null);
                  setDrop(null);
                }}
                onPointerCancel={() => {
                  setDragging(null);
                  setDrop(null);
                }}
              >
                <GripVertical aria-hidden="true" strokeWidth={1.75} className={icon} />
              </button>
            )}
            {dim ? null : (
              <button
                type="button"
                aria-label={t(layer.locked ? 'workspace.layers.unlock' : 'workspace.layers.lock', {
                  name,
                })}
                className={cn(
                  quiet,
                  layer.locked ? 'opacity-100' : !on && 'w-0 group-hover:w-7 focus-visible:w-7',
                )}
                onClick={() => edits.lock(layer.id, !layer.locked)}
              >
                {layer.locked ? (
                  <Lock aria-hidden="true" strokeWidth={1.75} className={icon} />
                ) : (
                  <LockOpen aria-hidden="true" strokeWidth={1.75} className={icon} />
                )}
              </button>
            )}
            {covered ? null : (
              <button
                type="button"
                aria-label={t(layer.hidden ? 'workspace.layers.show' : 'workspace.layers.hide', {
                  name,
                })}
                className={cn(
                  quiet,
                  layer.hidden
                    ? 'opacity-100'
                    : !on && !layer.locked && 'w-0 group-hover:w-7 focus-visible:w-7',
                )}
                onClick={() => edits.hide(layer.id, !layer.hidden)}
              >
                {layer.hidden ? (
                  <EyeOff aria-hidden="true" strokeWidth={1.75} className={icon} />
                ) : (
                  <Eye aria-hidden="true" strokeWidth={1.75} className={icon} />
                )}
              </button>
            )}
          </>
        ) : (
          <>
            {layer.locked && !dim ? (
              <Lock
                aria-label={t('workspace.layers.locked')}
                strokeWidth={1.75}
                className="mx-2 size-4 shrink-0 text-muted-foreground"
              />
            ) : null}
            {layer.hidden && !covered ? (
              <EyeOff
                aria-label={t('workspace.layers.hidden')}
                strokeWidth={1.75}
                className="mx-2 size-4 shrink-0 text-muted-foreground"
              />
            ) : null}
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('workspace.layers.more', { name })}
              onClick={() => setActing(layer.id)}
            >
              <Ellipsis aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </>
        )}
      </li>
    );
  };

  const search = (
    <label className="flex h-10 shrink-0 items-center gap-2 rounded-md border border-input bg-card px-3 focus-within:ring-2 focus-within:ring-ring">
      <Search
        aria-hidden="true"
        strokeWidth={1.75}
        className="size-4 shrink-0 text-muted-foreground"
      />
      <input
        type="search"
        autoFocus={!docked}
        aria-label={t('workspace.layers.search')}
        placeholder={t('workspace.layers.search')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
      />
    </label>
  );

  return (
    <aside
      aria-label={t('workspace.layers.title')}
      className={cn(
        'flex flex-col gap-2',
        docked
          ? 'w-68 shrink-0 border-r p-2.5'
          : 'absolute inset-x-0 bottom-0 z-20 h-[54%] animate-in rounded-t-xl border-t bg-popover px-3 pt-1 pb-[env(safe-area-inset-bottom)] shadow-lg duration-200 slide-in-from-bottom sm:right-auto sm:left-3 sm:w-88 sm:border-x',
      )}
    >
      {docked ? null : (
        <div className="flex shrink-0 items-center">
          <h2 className="flex-1 pl-2 text-base font-semibold">{t('workspace.layers.title')}</h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('workspace.layers.search')}
            aria-expanded={searching}
            onClick={() => {
              setSearching(!searching);
              setQuery('');
            }}
          >
            <Search aria-hidden="true" strokeWidth={1.75} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('workspace.layers.close')}
            onClick={onClose}
          >
            <X aria-hidden="true" strokeWidth={1.75} />
          </Button>
        </div>
      )}
      {searching ? search : null}
      {rows.length === 0 ? (
        <p className="px-2 py-3 text-sm text-muted-foreground">
          {t(query.trim() ? 'workspace.layers.noMatch' : 'workspace.layers.empty')}
        </p>
      ) : (
        <ul ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {rows.slice(0, limit).map(renderRow)}
          {rows.length > limit ? (
            <li>
              <Button variant="ghost" className="w-full" onClick={() => setLimit(limit + PAGE)}>
                {t('workspace.layers.showMore', { count: rows.length - limit })}
              </Button>
            </li>
          ) : null}
        </ul>
      )}
      <LayerActions
        place={acted}
        frames={layers.filter((l) => l.kind === 'frame')}
        label={label}
        edits={{ ...edits, move }}
        onClose={() => setActing(null)}
      />
    </aside>
  );
}
