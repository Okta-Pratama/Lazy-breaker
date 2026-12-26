import { z } from 'zod';
import type { SceneElement } from './blb';
import {
  customOf,
  edited,
  groupsOf,
  isRecord,
  num,
  str,
  withCustom,
  type Custom,
  type EditStamp,
  type Elements,
} from './element';
import { apply, finish, outerBox, unionBox } from './inspect';
import { findLayer, readLayers, type Layer } from './layers';
import type { Box } from './placement';

/**
 * Susun otomatis (06 §4.8). Kelompok tidak punya elemen sendiri di Excalidraw, jadi setelannya
 * dititipkan di setiap anggotanya: `customData.lbLayouts[<id kelompok>]`. Bingkai menyimpannya di
 * dirinya sendiri: `customData.lbLayout`.
 *
 * Urutan isi tidak disimpan: dibaca dari susunan terakhir yang rapi (`before`). Excalidraw hanya
 * mencatat benda yang digeser pengguna untuk Urungkan, bukan tetangganya yang ikut menepi, jadi
 * susunan yang benar harus bisa dihitung lagi dari kembalinya satu benda itu saja.
 */
const layoutSchema = z.object({
  dir: z.enum(['row', 'column']),
  gap: z.number().min(0).max(1000),
  pad: z.number().min(0).max(1000),
  align: z.enum(['start', 'center', 'end']),
});
export type Layout = z.infer<typeof layoutSchema>;
export const LAYOUT_MAX = 1000;

interface Point {
  x: number;
  y: number;
}
const round = (value: number) => Math.round(value * 1000) / 1000 + 0;
const recordAt = (e: SceneElement, key: string): Custom => {
  const value = customOf(e)[key];
  return isRecord(value) ? value : {};
};
const keyOf = (parent: Layer) => parent.groupId ?? parent.id;

function layoutOf(parent: Layer, byId: ReadonlyMap<string, SceneElement>): Layout | null {
  if (parent.kind === 'element') return null;
  for (const id of parent.kind === 'frame' ? [parent.id] : parent.elementIds) {
    const e = byId.get(id);
    if (!e) continue;
    const value =
      parent.kind === 'frame' ? customOf(e).lbLayout : recordAt(e, 'lbLayouts')[keyOf(parent)];
    const parsed = layoutSchema.safeParse(value);
    if (parsed.success) return parsed.data;
  }
  return null;
}

const contains = (outer: Box, inner: Box) =>
  inner.x >= outer.x - 1 &&
  inner.y >= outer.y - 1 &&
  inner.x + inner.width <= outer.x + outer.width + 1 &&
  inner.y + inner.height <= outer.y + outer.height + 1;

const touches = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const SHAPES = new Set(['rectangle', 'ellipse', 'diamond']);
/** Yang bisa ditumpangi benda lain. */
const HOLDERS = new Set([...SHAPES, 'image', 'group', 'table']);
const STROKES = new Set(['line', 'freedraw']);

/** Isi papan yang sedang dihitung; perubahannya dikumpulkan supaya versinya naik sekali saja. */
class Sheet {
  readonly byId: Map<string, SceneElement>;
  readonly patches = new Map<string, Custom>();
  constructor(elements: Elements) {
    this.byId = new Map(elements.map((e) => [e.id, e]));
  }
  patch(id: string, patch: Custom) {
    const e = this.byId.get(id);
    if (!e) return;
    this.patches.set(id, { ...this.patches.get(id), ...patch });
    this.byId.set(id, { ...e, ...patch });
  }
  box(layer: Layer): Box {
    const members = layer.elementIds.flatMap((id) => this.byId.get(id) ?? []);
    // Isi bingkai dan teks di dalam bentuk tidak memperbesar wadahnya.
    const own =
      layer.kind === 'frame'
        ? members.filter((e) => e.id === layer.id)
        : members.filter((e) => !str(e.containerId) || members.length === 1);
    return unionBox(own.map(outerBox));
  }
  shift(layer: Layer, x: number, y: number) {
    if (Math.abs(x) < 0.001 && Math.abs(y) < 0.001) return;
    for (const id of layer.elementIds) {
      const e = this.byId.get(id);
      if (e) this.patch(id, { x: round(num(e.x) + x), y: round(num(e.y) + y) });
    }
  }
  mark(layer: Layer, mark: { to: string; x: number; y: number }) {
    for (const id of layer.elementIds) {
      const e = this.byId.get(id);
      const old = e && customOf(e).lbOn;
      if (!e || (isRecord(old) && old.to === mark.to && old.x === mark.x && old.y === mark.y))
        continue;
      this.patch(id, withCustom(e, 'lbOn', mark));
    }
  }
}

/** Papan pada satu saat: susunan lapisannya bisa dicari menurut id. */
class Snapshot extends Sheet {
  readonly layers = new Map<string, Layer>();
  constructor(elements: Elements) {
    super(elements);
    const visit = (layer: Layer) => {
      this.layers.set(layer.id, layer);
      layer.children.forEach(visit);
    };
    readLayers(elements).forEach(visit);
  }
}

const bottomUp = (parent: Layer) => [...parent.children].reverse();

/** Kotak di belakang yang memuat semua isi lainnya, mis. badan kartu atau tombol. */
function backdropOf(kids: Layer[], sheet: Sheet): Layer | null {
  if (kids.length < 2) return null;
  const boxes = kids.map((k) => sheet.box(k));
  return (
    kids.find(
      (k, i) =>
        k.kind === 'element' &&
        SHAPES.has(k.type) &&
        boxes.every((b) => contains(boxes[i] as Box, b)),
    ) ?? null
  );
}

/** Garis penghubung mengikuti benda yang ditempelinya, bukan ikut berbaris. */
const connects = (kid: Layer, sheet: Sheet) => {
  const e = sheet.byId.get(kid.id);
  return e?.type === 'arrow' && (isRecord(e.startBinding) || isRecord(e.endBinding));
};

/** Yang ikut berbaris. Yang dikunci, disembunyikan, atau menutupi seluruh bingkai tetap di tempatnya. */
const itemsOf = (kids: Layer[], backdrop: Layer | null, area: Box | null, sheet: Sheet) =>
  kids.filter(
    (kid) =>
      kid !== backdrop &&
      !kid.hidden &&
      !kid.locked &&
      !connects(kid, sheet) &&
      !(area && contains(sheet.box(kid), area)),
  );

const along = (b: Box, dir: Layout['dir']) =>
  dir === 'row' ? { start: b.x, size: b.width } : { start: b.y, size: b.height };
const middle = (b: Box, dir: Layout['dir']) => {
  const { start, size } = along(b, dir);
  return start + size / 2;
};

/** Seberapa jauh seluruh susunannya dipindah, supaya geseran satu benda bisa dibedakan. */
function commonShift(shifts: Point[]): Point {
  const seen = new Map<string, { shift: Point; times: number }>();
  for (const shift of [{ x: 0, y: 0 }, ...shifts]) {
    const key = `${Math.round(shift.x)} ${Math.round(shift.y)}`;
    const known = seen.get(key);
    // Diam menang bila jumlahnya sama: satu dari dua benda yang ditarik.
    seen.set(key, { shift, times: (known?.times ?? (seen.size === 0 ? -0.5 : 0)) + 1 });
  }
  return [...seen.values()].reduce((best, next) => (next.times > best.times ? next : best)).shift;
}

interface Past {
  parent: Layer;
  sheet: Snapshot;
  /** Isi yang dulu juga ada di induk yang sama. */
  siblings: ReadonlySet<string>;
  /** Pindahnya seluruh susunan sejak saat itu. */
  shift: Point;
}

function pastOf(
  parent: Layer,
  items: Layer[],
  anchor: Layer | null,
  sheet: Sheet,
  old: Snapshot | null,
) {
  const known = old?.layers.get(parent.id);
  // Baru dinyalakan: urutannya letak sekarang, bukan letak sebelum disusun.
  if (!known || !old || !layoutOf(known, old.byId)) return null;
  const siblings = new Set(known.children.map((k) => k.id));
  const past: Past = { parent: known, sheet: old, siblings, shift: { x: 0, y: 0 } };
  if (anchor && (anchor === parent || siblings.has(anchor.id)))
    past.shift = travel(anchor, sheet, past);
  else
    past.shift = commonShift(
      items.filter((k) => siblings.has(k.id)).map((k) => travel(k, sheet, past)),
    );
  return past;
}

const travel = (kid: Layer, sheet: Sheet, past: Past): Point => {
  const [a, b] = [past.sheet.box(kid), sheet.box(kid)];
  return { x: b.x - a.x, y: b.y - a.y };
};
const near = (a: Point, b: Point) => Math.abs(a.x - b.x) <= 0.5 && Math.abs(a.y - b.y) <= 0.5;
const strayed = (kid: Layer, sheet: Sheet, past: Past) =>
  !near(travel(kid, sheet, past), past.shift);

const markSchema = z.object({ to: z.string(), x: z.number(), y: z.number() });
type Mark = z.infer<typeof markSchema>;

/**
 * Yang menumpang di atas sebuah kotak, mis. tulisan di dalam isian, ikut kotaknya dan tidak
 * berbaris sendiri. Letaknya terhadap kotak itu dicatat (`customData.lbOn`), supaya tetap
 * menyatu saat kotaknya dihapus lalu diurungkan, dan saat tulisannya tumbuh melewati kotaknya.
 */
function stack(items: Layer[], sheet: Sheet, past: Past | null) {
  const byId = new Map(items.map((k) => [k.id, k]));
  const markOf = (kid: Layer): Mark | null => {
    const e = sheet.byId.get(kid.elementIds[0] ?? '');
    return markSchema.safeParse(e && customOf(e).lbOn).data ?? null;
  };
  const sits = (kid: Layer, lead: Layer, mark: Mark, on: Sheet) => {
    const [k, l] = [on.box(kid), on.box(lead)];
    return near({ x: k.x - l.x, y: k.y - l.y }, mark);
  };
  const place = (kid: Layer, lead: Layer): Mark => {
    const [k, l] = [sheet.box(kid), sheet.box(lead)];
    return { to: lead.id, x: round(k.x - l.x), y: round(k.y - l.y) };
  };
  const isNew = (kid: Layer) => !past?.siblings.has(kid.id);

  const marks = new Map<Layer, Mark>();
  /** Pernah menumpang; mungkin baru dikembalikan Urungkan ke atas kotaknya. */
  const doubtful = new Map<Layer, Mark>();
  const free: Layer[] = [];
  for (const kid of items) {
    const mark = markOf(kid);
    const lead = mark && byId.get(mark.to);
    if (!mark || !lead || lead === kid) {
      free.push(kid);
      continue;
    }
    if (sits(kid, lead, mark, sheet)) marks.set(kid, mark);
    else if (!past || isNew(kid)) free.push(kid);
    else if (!strayed(kid, sheet, past)) {
      // Kotaknya yang ditarik, atau baru kembali.
      if (isNew(lead) || sits(kid, lead, mark, past.sheet)) marks.set(kid, mark);
    } else if (!isNew(lead) && sits(kid, lead, mark, past.sheet)) {
      // Digeser di atas kotaknya: tetap menumpang selama masih menyentuhnya.
      if (touches(sheet.box(kid), sheet.box(lead))) marks.set(kid, place(kid, lead));
    } else doubtful.set(kid, mark);
  }
  // Benda lama yang mendarat di atas tetangganya sedang diurutkan, bukan ditumpangkan.
  const fresh = free.filter(isNew);
  for (const [i, kid] of fresh.entries()) {
    const box = sheet.box(kid);
    const lead = fresh.find((other, at) => {
      if (other === kid || !HOLDERS.has(other.type) || marks.has(other)) return false;
      const outer = sheet.box(other);
      return contains(outer, box) && !(contains(box, outer) && i < at);
    });
    if (lead) marks.set(kid, place(kid, lead));
  }
  // Tumpukan bertingkat: semuanya dihitung dari kotak terbawah.
  for (const [kid, mark] of marks) {
    const lead = byId.get(mark.to);
    const base = lead && marks.get(lead);
    if (base && base.to !== kid.id)
      marks.set(kid, { to: base.to, x: round(mark.x + base.x), y: round(mark.y + base.y) });
  }
  return { marks, doubtful, leads: items.filter((k) => !marks.has(k)) };
}

/**
 * Urutan isi. Yang tidak disentuh memakai urutan lamanya; yang ditarik melewati tetangganya bila
 * tepi depannya melampaui tengah tetangga itu. Aturan ini juga tepat membalik dirinya sendiri saat
 * benda yang sama dikembalikan Urungkan ke letak lamanya, berapa pun ukurannya.
 */
function inOrder(items: Layer[], dir: Layout['dir'], sheet: Sheet, past: Past | null): Layer[] {
  const byPlace = (list: Layer[], from: Sheet, way: Layout['dir']) =>
    [...list].sort((a, b) => middle(from.box(a), way) - middle(from.box(b), way));
  if (!past) return byPlace(items, sheet, dir);
  const oldDir = layoutOf(past.parent, past.sheet.byId)?.dir ?? dir;
  const anchors = byPlace(
    items.filter((k) => past.siblings.has(k.id) && !strayed(k, sheet, past)),
    past.sheet,
    oldDir,
  );
  const mids = anchors.map((k) => middle(sheet.box(k), dir));
  const guests = items
    .filter((k) => !anchors.includes(k))
    .map((kid) => {
      const { start, size } = along(sheet.box(kid), dir);
      const by = travel(kid, sheet, past);
      const forward =
        past.siblings.has(kid.id) &&
        (dir === 'row' ? by.x - past.shift.x : by.y - past.shift.y) > 0;
      const at = forward
        ? mids.filter((m) => m < start + size).length
        : mids.filter((m) => m <= start).length;
      return { kid, at, start };
    })
    .sort((a, b) => a.start - b.start);
  return [...anchors, null].flatMap((anchor, i) => [
    ...guests.filter((g) => g.at === i).map((g) => g.kid),
    ...(anchor ? [anchor] : []),
  ]);
}

function arrange(parent: Layer, layout: Layout, sheet: Sheet, old: Snapshot | null) {
  const kids = bottomUp(parent);
  const area = parent.kind === 'frame' ? sheet.box(parent) : null;
  const before = old?.layers.get(parent.id);
  const oldBackdrop = before && old && !area ? backdropOf(bottomUp(before), old) : null;
  // Isinya boleh tumbuh melewati kotaknya; kotak yang dulu di belakang tetap yang di belakang.
  const kept = kids.find((k) => k.id === oldBackdrop?.id);
  const found = area ? null : backdropOf(kids, sheet);
  const isOld = found && before?.children.some((k) => k.id === found.id);
  const backdrop = area ? null : (kept ?? (isOld && !oldBackdrop ? null : found));
  const inside = itemsOf(kids, backdrop, area, sheet);
  if (inside.length === 0) return;

  const anchor = area ? parent : backdrop;
  const past = pastOf(parent, inside, anchor, sheet, old);
  const { marks, doubtful, leads } = stack(inside, sheet, past);

  const row = layout.dir === 'row';
  const [main, cross] = row ? (['width', 'height'] as const) : (['height', 'width'] as const);
  const pad = anchor ? layout.pad : 0;
  const corner = (): Point => {
    if (anchor) return sheet.box(anchor);
    if (!past) return unionBox(leads.map((k) => sheet.box(k)));
    // Tanpa kotak, sudut awalnya ikut seluruh kelompok, bukan ikut satu benda yang ditarik.
    const all = bottomUp(past.parent);
    const lined = itemsOf(all, oldBackdrop, null, past.sheet);
    const start = unionBox((lined.length > 0 ? lined : all).map((k) => past.sheet.box(k)));
    return { x: start.x + past.shift.x, y: start.y + past.shift.y };
  };
  const origin = corner();
  const lineUp = (list: Layer[]) => {
    const ordered = inOrder(list, layout.dir, sheet, past);
    const boxes = ordered.map((kid) => sheet.box(kid));
    const widest = Math.max(0, ...boxes.map((b) => b[cross]));
    const room = area ? Math.max(0, area[cross] - pad * 2) : widest;
    const spots = new Map<Layer, Point>();
    let cursor = pad;
    ordered.forEach((kid, i) => {
      const b = boxes[i] as Box;
      const free = room - b[cross];
      const side =
        pad + (layout.align === 'start' ? 0 : layout.align === 'center' ? free / 2 : free);
      const [x, y] = row ? [cursor, side] : [side, cursor];
      spots.set(kid, { x: origin.x + x, y: origin.y + y });
      cursor += b[main] + layout.gap;
    });
    return { spots, length: cursor - layout.gap + pad, widest };
  };
  let line = lineUp(leads);
  if (doubtful.size > 0) {
    // Tanpa dia, apakah letaknya tepat di atas kotaknya seperti dulu?
    const { spots } = lineUp(leads.filter((k) => !doubtful.has(k)));
    for (const [kid, mark] of doubtful) {
      const lead = kids.find((k) => k.id === mark.to);
      const spot = lead && spots.get(lead);
      if (spot && near(sheet.box(kid), { x: spot.x + mark.x, y: spot.y + mark.y }))
        marks.set(kid, mark);
    }
    line = lineUp(leads.filter((k) => !marks.has(k)));
  }
  for (const [kid, spot] of line.spots) {
    const b = sheet.box(kid);
    sheet.shift(kid, spot.x - b.x, spot.y - b.y);
  }
  for (const [kid, mark] of marks) {
    const lead = kids.find((k) => k.id === mark.to);
    if (!lead) continue;
    const [k, l] = [sheet.box(kid), sheet.box(lead)];
    sheet.shift(kid, l.x + mark.x - k.x, l.y + mark.y - k.y);
    sheet.mark(kid, mark);
  }
  if (!backdrop) return;
  const size = { [main]: round(line.length), [cross]: round(line.widest + pad * 2) };
  const body = sheet.byId.get(backdrop.id);
  if (body && (num(body.width) !== size.width || num(body.height) !== size.height))
    sheet.patch(body.id, size);
}

/** Sudah rapi apa adanya, mis. setelannya baru diganti dan isinya sudah disusun ulang. */
function isTidy(parent: Layer, layout: Layout, sheet: Sheet): boolean {
  const probe = new Sheet(parent.elementIds.flatMap((id) => sheet.byId.get(id) ?? []));
  arrange(parent, layout, probe, null);
  return probe.patches.size === 0;
}

/**
 * Salinan memakai id kelompok baru, tetapi `customData` masih menyebut yang lama. Letak id lama di
 * `groupIds` benda aslinya menunjukkan pasangannya.
 */
function adoptCopies(elements: Elements, sheet: Sheet) {
  const level = new Map<string, number>();
  for (const e of elements) groupsOf(e).forEach((g, i) => level.set(g, i));
  for (const e of elements) {
    if (e.isDeleted) continue;
    const groups = groupsOf(e);
    for (const key of ['lbGroupNames', 'lbLayouts', 'lbLinks']) {
      const values = recordAt(sheet.byId.get(e.id) ?? e, key);
      const next = { ...values };
      for (const [id, value] of Object.entries(values)) {
        const own = groups[level.get(id) ?? -1];
        if (groups.includes(id) || !own || own in next) continue;
        next[own] = value;
      }
      if (Object.keys(next).length > Object.keys(values).length)
        sheet.patch(e.id, withCustom(sheet.byId.get(e.id) ?? e, key, next));
    }
  }
}

/**
 * Rapikan semua yang memakai susun otomatis, dari yang paling dalam. `null` = sudah rapi.
 * `before` = susunan terakhir yang rapi; tanpa itu urutannya dibaca dari letak sekarang.
 */
export function settleLayouts(
  elements: Elements,
  stamp: EditStamp,
  before: Elements | null = null,
): SceneElement[] | null {
  if (!usesLayouts(elements)) return null;
  const sheet = new Sheet(elements);
  adoptCopies(elements, sheet);
  const old = before && new Snapshot(before);
  const visit = (layer: Layer) => {
    layer.children.forEach(visit);
    const layout = layoutOf(layer, sheet.byId);
    // Isinya bertambah atau berkurang: sudut awalnya tetap harus diperiksa, walau sudah rapi.
    const was = old?.layers.get(layer.id)?.children;
    const kids = new Set(layer.children.map((k) => k.id));
    const sameKids = !was || (was.length === kids.size && was.every((k) => kids.has(k.id)));
    if (layout && !(old && sameKids && isTidy(layer, layout, sheet)))
      arrange(layer, layout, sheet, old);
  };
  readLayers(elements).forEach(visit);
  return finish(elements, apply(elements, sheet.patches, stamp), stamp);
}

/** Papan tanpa ini tidak perlu dihitung sama sekali. */
export const usesLayouts = (elements: Elements): boolean =>
  elements.some((e) => {
    const custom = customOf(e);
    return Boolean(custom.lbLayouts ?? custom.lbLayout ?? custom.lbGroupNames ?? custom.lbLinks);
  });

export interface LayoutReading {
  layout: Layout | null;
  /** Punya tepi: bingkai, atau kelompok dengan kotak di belakang isinya. */
  padded: boolean;
}

/** Pilihan yang bisa disusun: satu kelompok, satu bingkai, atau beberapa benda sekaligus. */
export function readLayout(elements: Elements, ids: readonly string[]): LayoutReading | null {
  const layers = readLayers(elements);
  const places = ids.flatMap((id) => findLayer(layers, id) ?? []);
  const [first] = places;
  if (!first) return null;
  const sheet = new Sheet(elements);
  if (places.length > 1) {
    const together = places.every((p) => p.parent === first.parent && p.layer.kind !== 'frame');
    const kids = places.map((p) => p.layer);
    return together ? { layout: null, padded: backdropOf(kids, sheet) !== null } : null;
  }
  const { layer } = first;
  // Tabel dan rumus punya susunannya sendiri, dan ikon hanyalah kumpulan garis.
  if (layer.kind === 'element' || (layer.kind === 'group' && layer.type !== 'group')) return null;
  const backdrop = layer.kind === 'group' ? backdropOf(bottomUp(layer), sheet) : null;
  if (layer.kind === 'group' && layer.children.every((k) => k === backdrop || STROKES.has(k.type)))
    return null;
  return {
    layout: layoutOf(layer, sheet.byId),
    padded: layer.kind === 'frame' || backdrop !== null,
  };
}

/** Apakah letak benda ini ditentukan induknya. */
export function isArranged(elements: Elements, ids: readonly string[]): boolean {
  const layers = readLayers(elements);
  const byId = new Map(elements.map((e) => [e.id, e]));
  return ids.some((id) => {
    const place = findLayer(layers, id);
    return place?.parent && !place.layer.locked ? layoutOf(place.parent, byId) !== null : false;
  });
}

/** Setelan awal ditebak dari letaknya sekarang, supaya menyalakannya hampir tidak menggeser apa pun. */
function guessLayout(kids: Layer[], area: Box | null, sheet: Sheet): Layout {
  const backdrop = area ? null : backdropOf(kids, sheet);
  const items = stack(itemsOf(kids, backdrop, area, sheet), sheet, null).leads;
  if (items.length === 0) return { dir: 'column', gap: 8, pad: 16, align: 'start' };
  const boxes = items.map((k) => sheet.box(k));
  const lined = (dir: Layout['dir']) => {
    const sorted = [...boxes].sort((a, b) => middle(a, dir) - middle(b, dir));
    const gaps = sorted.slice(1).map((b, i) => {
      const a = along(sorted[i] as Box, dir);
      return along(b, dir).start - a.start - a.size;
    });
    const mids = sorted.map((b) => middle(b, dir));
    return {
      gaps,
      overlap: gaps.reduce((sum, gap) => sum + Math.max(0, -gap), 0),
      spread: (mids.at(-1) ?? 0) - (mids[0] ?? 0),
    };
  };
  // Arah yang benda-bendanya tidak saling menimpa; label pendek di atas kotak lebar tetap "ke bawah".
  const [across, down] = [lined('row'), lined('column')];
  const row =
    across.overlap === down.overlap ? across.spread > down.spread : across.overlap < down.overlap;
  const dir = row ? 'row' : 'column';
  const { gaps } = row ? across : down;
  const typical = gaps.sort((a, b) => a - b)[Math.floor(gaps.length / 2)] ?? 8;
  const whole = unionBox(boxes);
  const outer = area ?? (backdrop && sheet.box(backdrop));
  const edges = outer ? [whole.x - outer.x, whole.y - outer.y] : [0];
  // Di bingkai yang jauh dari tepi atas biasanya memang sengaja; yang diikuti tepi terdekatnya.
  const edge = area ? Math.min(...edges) : Math.max(...edges);
  const limit = (value: number) => Math.round(Math.min(Math.max(0, value), 64));
  // Perataan yang paling sedikit menggeser isinya.
  const uneven = (share: number) => {
    const marks = boxes.map((b) => (row ? b.y + b.height * share : b.x + b.width * share));
    return Math.max(...marks) - Math.min(...marks);
  };
  const aligns = [
    ['start', uneven(0)],
    ['center', uneven(0.5)],
    ['end', uneven(1)],
  ] as const;
  const [align] = aligns.reduce((best, next) => (next[1] < best[1] ? next : best));
  return { dir, gap: limit(typical), pad: limit(edge), align };
}

/** `patch` null = matikan; isinya tetap di tempatnya. Beberapa benda dijadikan satu kelompok dulu. */
export function setLayout(
  elements: Elements,
  ids: readonly string[],
  patch: Partial<Layout> | null,
  stamp: EditStamp,
  newId: () => string,
): SceneElement[] | null {
  const reading = readLayout(elements, ids);
  if (!reading) return null;
  const layers = readLayers(elements);
  const places = ids.flatMap((id) => findLayer(layers, id) ?? []);
  const [first] = places;
  if (!first) return null;
  const sheet = new Sheet(elements);
  const alone = places.length === 1;
  const key = alone ? keyOf(first.layer) : newId();
  const kids = alone ? bottomUp(first.layer) : places.map((p) => p.layer);
  const members = alone ? first.layer.elementIds : kids.flatMap((k) => k.elementIds);
  if (!alone) {
    // `groupIds` diurutkan dari yang terdalam: kelompok baru tepat di dalam induknya.
    const parent = first.parent?.groupId;
    for (const id of members) {
      const groups = groupsOf(sheet.byId.get(id) as SceneElement);
      const at = parent ? groups.indexOf(parent) : groups.length;
      sheet.patch(id, { groupIds: [...groups.slice(0, at), key, ...groups.slice(at)] });
    }
  }
  const frame = alone && first.layer.kind === 'frame' ? first.layer : null;
  const write = (from: Elements, layout: Layout | null) => {
    const own = new Set(frame ? [frame.id] : members);
    return from.map((e) => {
      const { groupIds } = sheet.patches.get(e.id) ?? {};
      const grouped = groupIds ? { groupIds } : {};
      if (!own.has(e.id)) return e;
      if (frame) return edited(e, withCustom(e, 'lbLayout', layout ?? undefined), stamp);
      const others = Object.entries(recordAt(e, 'lbLayouts')).filter(([k]) => k !== key);
      const all = Object.fromEntries(layout ? [...others, [key, layout]] : others);
      const value = Object.keys(all).length > 0 ? all : undefined;
      return edited(e, { ...grouped, ...withCustom(e, 'lbLayouts', value) }, stamp);
    });
  };
  if (!patch) return write(elements, null);
  const start =
    reading.layout ?? guessLayout(kids, frame ? sheet.box(frame) : null, new Sheet(elements));
  // Dirapikan dulu menurut tebakannya, supaya urutannya terbaca sebelum arahnya diganti.
  const first0 = reading.layout ? elements : write(elements, start);
  const settled = reading.layout ? elements : (settleLayouts(first0, stamp) ?? first0);
  const next = write(settled, layoutSchema.parse({ ...start, ...patch }));
  return settleLayouts(next, stamp, settled) ?? next;
}
