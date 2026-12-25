import type { SceneElement } from './blb';

/**
 * Daftar lapisan papan tulis (06 §4.4). Excalidraw hanya mengenal urutan elemen, `frameId`, dan
 * `groupIds`; daftar bertingkat ini disusun dari ketiganya. Nama dan "sembunyi" yang tidak
 * dikenalnya disimpan di `customData`, jadi berkasnya tetap terbaca Excalidraw biasa.
 */
export interface Layer {
  /** Id elemen, atau `group:<id kelompok>:<id bingkai>`. */
  id: string;
  kind: 'frame' | 'group' | 'element';
  /** Jenis elemen Excalidraw, atau `group` | `table` | `formula`. */
  type: string;
  /** Nama dari pengguna; kosong bila belum diberi. */
  name: string;
  /** Tulisan di dalamnya, untuk nama bawaan. */
  text: string;
  hidden: boolean;
  locked: boolean;
  /** Semua elemen di dalamnya, termasuk dirinya. */
  elementIds: string[];
  /** Yang ditandai saat dipilih di kanvas (teks di dalam bentuk ikut bentuknya). */
  selectIds: string[];
  /** Hanya untuk kelompok. */
  groupId?: string;
  /** Yang paling depan lebih dulu. */
  children: Layer[];
}

/** Sela di daftar: di dalam `parent`, tepat di atas `above` (`null` = paling bawah). */
export interface LayerTarget {
  parent: string | null;
  above: string | null;
}

export interface LayerPlace {
  layer: Layer;
  parent: Layer | null;
  siblings: Layer[];
  index: number;
}

export type DropPosition = 'before' | 'inside' | 'after';

export interface EditStamp {
  nonce: number;
  now: number;
}

export const LAYER_NAME_MAX = 200;

type Elements = readonly SceneElement[];
type Custom = Record<string, unknown>;

const num = (value: unknown, fallback = 0) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;
const str = (value: unknown) => (typeof value === 'string' ? value : '');
const isRecord = (value: unknown): value is Custom => typeof value === 'object' && value !== null;
const customOf = (e: SceneElement): Custom => (isRecord(e.customData) ? e.customData : {});
const groupsOf = (e: SceneElement): string[] =>
  Array.isArray(e.groupIds) ? e.groupIds.filter((g): g is string => typeof g === 'string') : [];

interface HiddenMark {
  by: string;
  opacity: number;
  locked: boolean;
}

function hiddenMark(e: SceneElement): HiddenMark | null {
  const mark = customOf(e).lbHidden;
  if (!isRecord(mark)) return null;
  return { by: str(mark.by), opacity: num(mark.opacity, 100), locked: mark.locked === true };
}

function groupName(members: Elements, groupId: string): string {
  for (const e of members) {
    const names = customOf(e).lbGroupNames;
    const name = isRecord(names) ? str(names[groupId]) : '';
    if (name) return name;
  }
  return '';
}

export function readLayers(elements: Elements): Layer[] {
  const alive = elements.filter((e) => !e.isDeleted);
  const byId = new Map(alive.map((e) => [e.id, e]));
  const position = new Map(alive.map((e, i) => [e.id, i]));
  const bound = new Map<string, SceneElement[]>();
  const inFrame = new Map<string, SceneElement[]>();
  const root: SceneElement[] = [];
  const add = (map: Map<string, SceneElement[]>, key: string, e: SceneElement) => {
    const list = map.get(key);
    if (list) list.push(e);
    else map.set(key, [e]);
  };
  for (const e of alive) {
    const container = str(e.containerId);
    const frame = str(e.frameId);
    if (container && byId.has(container)) add(bound, container, e);
    else if (frame && byId.get(frame)?.type === 'frame' && e.type !== 'frame')
      add(inFrame, frame, e);
    else root.push(e);
  }

  const flags = (ids: string[]) => {
    const members = ids.map((id) => byId.get(id) as SceneElement);
    return {
      hidden: members.every((e) => hiddenMark(e) !== null),
      locked: members.every((e) => hiddenMark(e)?.locked ?? e.locked === true),
    };
  };

  const single = (e: SceneElement): Layer => {
    const texts = bound.get(e.id) ?? [];
    const elementIds = [e.id, ...texts.map((t) => t.id)];
    const formula = customOf(e).lbFormula;
    return {
      id: e.id,
      kind: 'element',
      type: formula ? 'formula' : e.type,
      name: str(customOf(e).lbName),
      text: [e, ...texts].map((t) => str(t.text).trim()).find(Boolean) ?? '',
      ...flags(elementIds),
      elementIds,
      selectIds: [e.id],
      children: [],
    };
  };

  /** `level` 0 = kelompok terluar; `groupIds` Excalidraw diurutkan dari yang terdalam. */
  const nest = (items: SceneElement[], level: number, frame: string): Layer[] => {
    const layers: Layer[] = [];
    const seen = new Set<string>();
    for (const e of [...items].reverse()) {
      const groupId = groupsOf(e).at(-1 - level);
      if (!groupId) {
        layers.push(single(e));
        continue;
      }
      if (seen.has(groupId)) continue;
      seen.add(groupId);
      const members = items.filter((m) => groupsOf(m).at(-1 - level) === groupId);
      const children = nest(members, level + 1, frame);
      const [only] = children;
      if (only && children.length === 1) {
        layers.push(only);
        continue;
      }
      const elementIds = children.flatMap((c) => c.elementIds);
      layers.push({
        id: `group:${groupId}:${frame}`,
        kind: 'group',
        type: members.some((m) => customOf(m).lbTable) ? 'table' : 'group',
        name: groupName(members, groupId),
        // Yang digambar lebih dulu biasanya judulnya.
        text: children.map((c) => c.text).findLast(Boolean) ?? '',
        ...flags(elementIds),
        elementIds,
        selectIds: children.flatMap((c) => c.selectIds),
        groupId,
        children,
      });
    }
    return layers;
  };

  const frameLayer = (frame: SceneElement): Layer => {
    const children = nest(inFrame.get(frame.id) ?? [], 0, frame.id);
    const elementIds = [frame.id, ...children.flatMap((c) => c.elementIds)];
    return {
      id: frame.id,
      kind: 'frame',
      type: 'frame',
      name: str(frame.name).trim(),
      text: '',
      ...flags(elementIds),
      elementIds,
      selectIds: [frame.id],
      children,
    };
  };

  const frames = root.filter((e) => e.type === 'frame').map(frameLayer);
  const top = (l: Layer) => Math.max(...l.elementIds.map((id) => position.get(id) ?? 0));
  return [
    ...frames,
    ...nest(
      root.filter((e) => e.type !== 'frame'),
      0,
      '',
    ),
  ].sort((a, b) => top(b) - top(a));
}

export function findLayer(
  layers: Layer[],
  id: string,
  parent: Layer | null = null,
): LayerPlace | null {
  for (const [index, layer] of layers.entries()) {
    if (layer.id === id) return { layer, parent, siblings: layers, index };
    const deeper = findLayer(layer.children, id, layer);
    if (deeper) return deeper;
  }
  return null;
}

/** Baris yang sedang terpilih di kanvas; isi dari baris terpilih tidak disebut lagi. */
export function selectedLayerIds(layers: Layer[], selected: ReadonlySet<string>): string[] {
  if (selected.size === 0) return [];
  return layers.flatMap((l) =>
    l.selectIds.every((id) => selected.has(id)) ? [l.id] : selectedLayerIds(l.children, selected),
  );
}

/** Isi kelompok tetap di kelompoknya, dan bingkai tidak masuk ke bingkai lain. */
function allowed({ layer, parent }: LayerPlace, target: Layer | null): boolean {
  if ((target?.id ?? null) === (parent?.id ?? null)) return true;
  if (parent?.kind === 'group') return false;
  return target === null || (target.kind === 'frame' && layer.kind !== 'frame');
}

/** Tempat jatuh saat baris `id` dilepas di atas baris `overId`; `null` = tidak boleh. */
export function resolveDrop(
  layers: Layer[],
  id: string,
  overId: string,
  position: DropPosition,
): LayerTarget | null {
  const moving = findLayer(layers, id);
  let over = findLayer(layers, overId);
  if (!moving || !over || over.layer.id === id || findLayer(moving.layer.children, overId))
    return null;
  const above = (siblings: Layer[], index: number) =>
    siblings.slice(index).find((s) => s.id !== id)?.id ?? null;
  if (position === 'inside' && over.layer.kind === 'frame' && allowed(moving, over.layer))
    return { parent: over.layer.id, above: above(over.layer.children, 0) };
  while (!allowed(moving, over.parent)) {
    const up: LayerPlace | null = over.parent && findLayer(layers, over.parent.id);
    if (!up) return null;
    over = up;
  }
  return {
    parent: over.parent?.id ?? null,
    above: above(over.siblings, over.index + (position === 'before' ? 0 : 1)),
  };
}

const edited = (e: SceneElement, patch: Custom, { nonce, now }: EditStamp): SceneElement => ({
  ...e,
  ...patch,
  version: e.version + 1,
  versionNonce: nonce,
  updated: now,
});

/** Geseran supaya benda yang pindah bingkai tetap terlihat (bingkai memotong isinya). */
function shiftInto(block: Elements, from: SceneElement | undefined, to: SceneElement) {
  const left = Math.min(...block.map((e) => num(e.x)));
  const top = Math.min(...block.map((e) => num(e.y)));
  const width = Math.max(...block.map((e) => num(e.x) + num(e.width))) - left;
  const height = Math.max(...block.map((e) => num(e.y) + num(e.height))) - top;
  const fit = (start: number, size: number, frameStart: number, frameSize: number) =>
    Math.max(frameStart, Math.min(start, frameStart + frameSize - size));
  const x = from ? left - num(from.x) + num(to.x) : left;
  const y = from ? top - num(from.y) + num(to.y) : top;
  return {
    x: fit(x, width, num(to.x), num(to.width)) - left,
    y: fit(y, height, num(to.y), num(to.height)) - top,
  };
}

/** `null` = tidak boleh, atau memang sudah di sana. Yang terhapus ikut dibawa apa adanya. */
export function moveLayer(
  elements: Elements,
  id: string,
  target: LayerTarget,
  stamp: EditStamp,
): SceneElement[] | null {
  const layers = readLayers(elements);
  const place = findLayer(layers, id);
  const into = target.parent === null ? null : (findLayer(layers, target.parent)?.layer ?? null);
  if (!place || (target.parent !== null && !into) || !allowed(place, into)) return null;
  const others = (into ? into.children : layers).filter((l) => l.id !== id);
  const above = target.above === null ? null : others.find((l) => l.id === target.above);
  if (above === undefined) return null;

  const ids = new Set(place.layer.elementIds);
  const rest = elements.filter((e) => !ids.has(e.id));
  let block = elements.filter((e) => ids.has(e.id));
  const at = new Map(rest.map((e, i) => [e.id, i]));
  const indexes = (l: Layer) => l.elementIds.map((e) => at.get(e) ?? 0);
  const index = above
    ? Math.max(...indexes(above)) + 1
    : others.length > 0
      ? Math.min(...others.flatMap(indexes))
      : into
        ? (at.get(into.id) ?? 0)
        : 0;

  if ((into?.id ?? null) !== (place.parent?.id ?? null)) {
    const byId = (key: string | undefined) => elements.find((e) => e.id === key);
    const frame = byId(into?.id);
    const shift = frame ? shiftInto(block, byId(place.parent?.id), frame) : { x: 0, y: 0 };
    block = block.map((e) =>
      edited(
        e,
        { frameId: frame?.id ?? null, x: num(e.x) + shift.x, y: num(e.y) + shift.y },
        stamp,
      ),
    );
  }
  const next = [...rest.slice(0, index), ...block, ...rest.slice(index)];
  return next.every((e, i) => e === elements[i]) ? null : next;
}

/** Ubah elemen di dalam satu lapisan; `patch` null = elemen itu dibiarkan. */
function patchLayer(
  elements: Elements,
  id: string,
  stamp: EditStamp,
  patch: (e: SceneElement, layer: Layer, members: Elements) => Custom | null,
): SceneElement[] | null {
  const layer = findLayer(readLayers(elements), id)?.layer;
  if (!layer) return null;
  const ids = new Set(layer.elementIds);
  const members = elements.filter((e) => ids.has(e.id));
  const next = elements.map((e) => {
    const change = ids.has(e.id) ? patch(e, layer, members) : null;
    return change ? edited(e, change, stamp) : e;
  });
  return next.some((e, i) => e !== elements[i]) ? next : null;
}

const withCustom = (e: SceneElement, key: string, value: unknown): Custom => {
  const custom = Object.fromEntries(Object.entries(customOf(e)).filter(([k]) => k !== key));
  if (value !== undefined) custom[key] = value;
  return { customData: Object.keys(custom).length > 0 ? custom : undefined };
};

const revealed = (e: SceneElement, mark: HiddenMark): Custom => ({
  opacity: mark.opacity,
  locked: mark.locked,
  ...withCustom(e, 'lbHidden', undefined),
});

/** Excalidraw tidak mengenal "sembunyi": dibuat tembus pandang dan terkunci, nilai asli disimpan. */
export function hideLayer(elements: Elements, id: string, hidden: boolean, stamp: EditStamp) {
  return patchLayer(elements, id, stamp, (e, layer, members) => {
    const mark = hiddenMark(e);
    if (hidden) {
      if (mark) return null;
      const lbHidden = { by: layer.id, opacity: num(e.opacity, 100), locked: e.locked === true };
      return { opacity: 0, locked: true, ...withCustom(e, 'lbHidden', lbHidden) };
    }
    if (!mark) return null;
    // Isi yang disembunyikan sendiri sebelumnya tetap tersembunyi.
    const own = members.some((m) => hiddenMark(m)?.by === layer.id);
    return own && mark.by !== layer.id ? null : revealed(e, mark);
  });
}

/** Isi bingkai seperti sebelum bingkainya disembunyikan (untuk sampul kartu). */
export const revealHiddenBy = (elements: Elements, id: string): SceneElement[] =>
  elements.map((e) => {
    const mark = hiddenMark(e);
    return mark?.by === id ? { ...e, ...revealed(e, mark) } : e;
  });

export const lockLayer = (elements: Elements, id: string, locked: boolean, stamp: EditStamp) =>
  patchLayer(elements, id, stamp, (e) => {
    const mark = hiddenMark(e);
    if (mark) return mark.locked === locked ? null : withCustom(e, 'lbHidden', { ...mark, locked });
    return (e.locked === true) === locked ? null : { locked };
  });

export function renameLayer(elements: Elements, id: string, name: string, stamp: EditStamp) {
  const next = name.trim().slice(0, LAYER_NAME_MAX);
  return patchLayer(elements, id, stamp, (e, layer) => {
    if (next === layer.name) return null;
    if (layer.kind === 'frame') return e.id === layer.id ? { name: next || null } : null;
    if (layer.kind === 'element')
      return e.id === layer.id ? withCustom(e, 'lbName', next || undefined) : null;
    const { groupId = '' } = layer;
    const old = customOf(e).lbGroupNames;
    const names = Object.fromEntries(
      Object.entries(isRecord(old) ? old : {}).filter(([key]) => key !== groupId),
    );
    if (next) names[groupId] = next;
    return withCustom(e, 'lbGroupNames', Object.keys(names).length > 0 ? names : undefined);
  });
}

export const deleteLayer = (elements: Elements, id: string, stamp: EditStamp) =>
  patchLayer(elements, id, stamp, () => ({ isDeleted: true }));
