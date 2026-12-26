import { z } from 'zod';
import type { SceneElement } from './blb';
import {
  customOf,
  edited,
  isRecord,
  str,
  withCustom,
  type Custom,
  type EditStamp,
  type Elements,
} from './element';
import { outerBox, unionBox } from './inspect';
import { findLayer, readLayers, type Layer } from './layers';
import type { Box } from './placement';

/**
 * Prototipe (06 §4.9): benda disambungkan ke bingkai lain, lalu rancangannya bisa diketuk seperti
 * aplikasi sungguhan. Sambungannya dititipkan di benda asalnya, `customData.lbLinks`: kuncinya id
 * kelompok, atau `self` untuk satu elemen (id elemen berubah saat disalin, `self` tidak).
 */
export const LINK_MOVES = [
  'instant',
  'dissolve',
  'slide-left',
  'slide-right',
  'slide-up',
  'slide-down',
] as const;
export type LinkMove = (typeof LINK_MOVES)[number];
/** Tujuan khusus: halaman yang dibuka sebelumnya. */
export const LINK_BACK = 'back';

const linkSchema = z.object({ to: z.string().min(1).max(200), move: z.enum(LINK_MOVES) });
export type PrototypeLink = z.infer<typeof linkSchema>;

const SELF = 'self';
const keyOf = (layer: Layer) => layer.groupId ?? SELF;
const linksOf = (e: SceneElement): Custom => {
  const value = customOf(e).lbLinks;
  return isRecord(value) ? value : {};
};
/** Elemen yang membawa sambungan lapisan ini. */
const carriers = (layer: Layer) =>
  layer.kind === 'group' ? layer.elementIds : layer.elementIds.slice(0, 1);

const mapOf = (elements: Elements) => new Map(elements.map((e) => [e.id, e]));

function linkOf(layer: Layer, byId: ReadonlyMap<string, SceneElement>): PrototypeLink | null {
  for (const id of carriers(layer)) {
    const e = byId.get(id);
    const parsed = e && linkSchema.safeParse(linksOf(e)[keyOf(layer)]);
    if (parsed?.success) return parsed.data;
  }
  return null;
}

function boxOf(layer: Layer, byId: ReadonlyMap<string, SceneElement>): Box {
  const members = carriers(layer).flatMap((id) => byId.get(id) ?? []);
  const own = members.filter((e) => !str(e.containerId));
  return unionBox((own.length > 0 ? own : members).map(outerBox));
}

export interface PrototypeFrame {
  id: string;
  name: string;
  box: Box;
}

/** Halaman prototipe, urut seperti dibaca: kiri ke kanan, lalu atas ke bawah. */
const framesOf = (elements: Elements): PrototypeFrame[] =>
  elements
    .filter((e) => e.type === 'frame' && !e.isDeleted)
    .map((e) => ({ id: e.id, name: str(e.name).trim(), box: outerBox(e) }))
    .sort((a, b) => a.box.x - b.box.x || a.box.y - b.box.y);

function startOf(elements: Elements, frames: PrototypeFrame[]): string | null {
  const marked = elements.find((e) => !e.isDeleted && customOf(e).lbStart === true);
  return frames.find((f) => f.id === marked?.id)?.id ?? frames[0]?.id ?? null;
}

/** Semua lapisan yang tersambung, beserta bingkai yang memuatnya. */
function linkedLayers(elements: Elements) {
  const byId = mapOf(elements);
  const found: { layer: Layer; frame: string; link: PrototypeLink }[] = [];
  const visit = (layer: Layer, frame: string | null) => {
    if (layer.hidden) return;
    const inside = layer.kind === 'frame' ? layer.id : frame;
    const link = inside ? linkOf(layer, byId) : null;
    if (inside && link) found.push({ layer, frame: inside, link });
    // Yang di belakang lebih dulu, supaya yang di depan menerima ketukan.
    for (const child of [...layer.children].reverse()) visit(child, inside);
  };
  for (const layer of readLayers(elements)) visit(layer, null);
  return { found, byId };
}

export interface PrototypeSpot extends Box {
  id: string;
  /** Nama atau tulisannya; kosong bila tidak ada. */
  name: string;
  link: PrototypeLink;
}
export interface PrototypePage {
  id: string;
  name: string;
  width: number;
  height: number;
  /** Letaknya dihitung dari pojok bingkai, dan dipotong di tepinya. */
  spots: PrototypeSpot[];
}
export interface Prototype {
  start: string;
  pages: PrototypePage[];
}

/** `null` = papan belum punya bingkai. */
export function readPrototype(elements: Elements): Prototype | null {
  const frames = framesOf(elements);
  const start = startOf(elements, frames);
  if (!start) return null;
  const { found, byId } = linkedLayers(elements);
  const known = new Set(frames.map((f) => f.id));
  const pages = frames.map(({ id, name, box }) => ({
    id,
    name,
    width: box.width,
    height: box.height,
    spots: found.flatMap(({ layer, frame, link }) => {
      if (frame !== id || (link.to !== LINK_BACK && !known.has(link.to))) return [];
      const at = boxOf(layer, byId);
      const x = Math.max(0, at.x - box.x);
      const y = Math.max(0, at.y - box.y);
      const width = Math.min(box.width, at.x + at.width - box.x) - x;
      const height = Math.min(box.height, at.y + at.height - box.y) - y;
      if (width <= 0 || height <= 0) return [];
      return [{ id: layer.id, name: layer.name || layer.text, link, x, y, width, height }];
    }),
  }));
  return { start, pages };
}

export interface PrototypeArrow {
  id: string;
  from: Box;
  to: Box;
}
export interface PrototypeReading {
  frames: PrototypeFrame[];
  start: string | null;
  arrows: PrototypeArrow[];
  /** Benda yang dipilih, bila bisa disambungkan (satu benda di dalam bingkai, atau bingkainya). */
  source: {
    id: string;
    box: Box;
    frame: string;
    link: PrototypeLink | null;
    broken: boolean;
  } | null;
}

/** Yang ditampilkan tab Prototipe dan panah di atas kanvas. */
export function inspectPrototype(elements: Elements, ids: readonly string[]): PrototypeReading {
  const frames = framesOf(elements);
  const { found, byId } = linkedLayers(elements);
  const boxes = new Map(frames.map((f) => [f.id, f.box]));
  const layers = readLayers(elements);
  const place = ids.length === 1 ? findLayer(layers, ids[0] ?? '') : null;
  const holder = place && frameAround(layers, place.layer);
  const link = place && linkOf(place.layer, byId);
  return {
    frames,
    start: startOf(elements, frames),
    arrows: found.flatMap(({ layer, link: { to } }) => {
      const target = boxes.get(to);
      return target ? [{ id: layer.id, from: boxOf(layer, byId), to: target }] : [];
    }),
    source:
      place && holder
        ? {
            id: place.layer.id,
            box: boxOf(place.layer, byId),
            frame: holder,
            link,
            broken: link !== null && link.to !== LINK_BACK && !boxes.has(link.to),
          }
        : null,
  };
}

function frameAround(layers: Layer[], layer: Layer): string | null {
  if (layer.kind === 'frame') return layer.id;
  const holds = (l: Layer): boolean => l === layer || l.children.some(holds);
  return layers.find((l) => l.kind === 'frame' && holds(l))?.id ?? null;
}

/** `null` = lepas sambungannya. Bingkai tidak bisa disambungkan ke dirinya sendiri. */
export function setLink(
  elements: Elements,
  id: string,
  patch: Partial<PrototypeLink> | null,
  stamp: EditStamp,
): SceneElement[] | null {
  const layers = readLayers(elements);
  const layer = findLayer(layers, id)?.layer;
  const frame = layer && frameAround(layers, layer);
  if (!layer || !frame) return null;
  const old = linkOf(layer, mapOf(elements));
  const next = patch && linkSchema.safeParse({ move: 'instant', ...old, ...patch });
  if (next && (!next.success || next.data.to === frame)) return null;
  const link = next?.data ?? null;
  if (link?.to === old?.to && link?.move === old?.move) return null;
  const own = new Set(carriers(layer));
  const key = keyOf(layer);
  return elements.map((e) => {
    if (!own.has(e.id)) return e;
    const others = Object.entries(linksOf(e)).filter(([k]) => k !== key);
    const all = link ? [...others, [key, link] as const] : others;
    const value = all.length > 0 ? Object.fromEntries(all) : undefined;
    return edited(e, withCustom(e, 'lbLinks', value), stamp);
  });
}

/** Halaman yang pertama kali tampil saat prototipe dicoba. */
export function setStart(elements: Elements, frameId: string, stamp: EditStamp) {
  const wrong = (e: SceneElement) => (customOf(e).lbStart === true) !== (e.id === frameId);
  if (!elements.some((e) => e.id === frameId && e.type === 'frame') || !elements.some(wrong))
    return null;
  return elements.map((e) =>
    wrong(e) ? edited(e, withCustom(e, 'lbStart', e.id === frameId ? true : undefined), stamp) : e,
  );
}

/**
 * Salinan yang baru masuk ke papan: sambungan ke halaman yang tidak ada di sini dilepas, dan
 * halaman pertama papan ini tidak direbut.
 */
export function withoutStrayLinks(copies: SceneElement[], board: Elements): SceneElement[] {
  const known = new Set(framesOf([...board, ...copies]).map((f) => f.id));
  const leads = (link: unknown) =>
    isRecord(link) && (link.to === LINK_BACK || known.has(str(link.to)));
  return copies.map((e) => {
    const all = Object.entries(linksOf(e));
    const kept = all.filter(([, link]) => leads(link));
    const value = kept.length > 0 ? Object.fromEntries(kept) : undefined;
    const next = kept.length === all.length ? e : { ...e, ...withCustom(e, 'lbLinks', value) };
    return customOf(e).lbStart ? { ...next, ...withCustom(next, 'lbStart', undefined) } : next;
  });
}
