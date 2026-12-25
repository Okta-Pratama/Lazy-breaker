import { z } from 'zod';
import type { SceneElement } from './blb';
import { isEffect } from './effects';
import {
  customOf,
  edited,
  groupsOf,
  hiddenMark,
  isRecord,
  num,
  pointsOffset,
  str,
  withCustom,
  type Custom,
  type EditStamp,
  type Elements,
} from './element';
import { unionBox } from './inspect';
import { findLayer, readLayers, type Layer } from './layers';
import { boxesOf, spotFor, type PlaceTarget } from './placement';
import { isVector } from './vector';

/**
 * Komponen induk dan salinannya (06 §4.10). Yang diubah di induk ikut berubah di semua salinan,
 * kecuali bagian yang sudah dibuat berbeda di salinan itu.
 *
 * Tandanya dititipkan di setiap elemen, `customData.lbCopies[<id komponen>]`. Excalidraw menyalin
 * `customData` apa adanya tetapi memberi id baru, jadi elemen yang `self`-nya bukan id sendiri
 * pasti salinan baru: menyalin induk dengan cara apa pun langsung menghasilkan salinan.
 */
const markSchema = z.object({
  /** Bagian ke berapa dari komponennya; sama di induk dan semua salinan. */
  p: z.string(),
  self: z.string(),
  /** Kelompok yang menjadi satu komponen; kosong untuk satu benda tanpa kelompok. */
  g: z.string(),
  /** Letak `g` di `groupIds`, untuk mengenali kelompok baru setelah disalin. */
  at: z.number().int(),
  main: z.boolean().optional(),
  /** Terhapus karena bagian induknya dihapus, bukan oleh pengguna. */
  gone: z.boolean().optional(),
});
type Mark = z.infer<typeof markSchema>;

const KEY = 'lbCopies';
const rawMarks = (e: SceneElement): Custom => {
  const value = customOf(e)[KEY];
  return isRecord(value) ? value : {};
};
/** Dibaca berkali-kali per perubahan. Objeknya selalu diganti, jadi hasilnya boleh disimpan. */
const read = new WeakMap<Custom, readonly (readonly [string, Mark])[]>();
const NO_MARKS: readonly (readonly [string, Mark])[] = [];
function marksOf(e: SceneElement): readonly (readonly [string, Mark])[] {
  const raw = customOf(e)[KEY];
  if (!isRecord(raw)) return NO_MARKS;
  const known = read.get(raw);
  if (known) return known;
  const marks = Object.entries(raw).flatMap(([of, value]) => {
    const parsed = markSchema.safeParse(value);
    return parsed.success ? [[of, parsed.data] as const] : [];
  });
  read.set(raw, marks);
  return marks;
}
const markOf = (e: SceneElement, of: string) => marksOf(e).find(([id]) => id === of)?.[1];
const withMarks = (e: SceneElement, marks: Record<string, unknown>) =>
  withCustom(e, KEY, Object.keys(marks).length > 0 ? marks : undefined);
/** Satu salinan (atau induk) dikenali dari kelompoknya, atau dari bendanya sendiri. */
const rootOf = (e: SceneElement, mark: Mark) => mark.g || str(e.containerId) || e.id;
const settledMark = (e: SceneElement, mark: Mark) => mark.self === e.id;

/** Urutan kunci tidak dihitung: `customData` ditulis ulang di banyak tempat. */
function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((v, i) => same(v, b[i]));
  if (Array.isArray(a) || Array.isArray(b) || !isRecord(a) || !isRecord(b)) return false;
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => same(a[k], b[k]));
}
const omit = (value: Custom, ...keys: string[]): Custom =>
  Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key)));
interface Point {
  x: number;
  y: number;
}
const minus = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
const near = (a: Point, b: Point) => Math.abs(a.x - b.x) < 0.1 && Math.abs(a.y - b.y) < 0.1;

/** Jarak yang paling banyak dipakai; seri = yang pertama. */
function common(points: Point[]): Point {
  const counts = new Map<string, { point: Point; n: number }>();
  for (const point of points) {
    const key = `${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
    const old = counts.get(key);
    if (old) old.n += 1;
    else counts.set(key, { point, n: 1 });
  }
  const [best] = [...counts.values()].sort((a, b) => b.n - a.n);
  return best?.point ?? { x: 0, y: 0 };
}

/** Bagian teks yang diam saat isinya memanjang, supaya teks di tengah tetap di tengah. */
function shareOf(e: SceneElement): Point {
  if (e.type !== 'text') return { x: 0, y: 0 };
  const x = e.textAlign === 'center' ? 0.5 : e.textAlign === 'right' ? 1 : 0;
  const y = e.verticalAlign === 'middle' ? 0.5 : e.verticalAlign === 'bottom' ? 1 : 0;
  return { x, y: str(e.containerId) ? y : 0 };
}
const anchorOf = (e: SceneElement): Point => {
  const share = shareOf(e);
  // Garis yang dibalik menyimpan titiknya di kiri `x`; yang dibandingkan tempatnya yang terlihat.
  const from = pointsOffset(e.points);
  return {
    x: num(e.x) + from.x + num(e.width) * share.x,
    y: num(e.y) + from.y + num(e.height) * share.y,
  };
};

/**
 * Seberapa jauh induknya digeser sebagai satu kesatuan. Selama ada bagian yang diam, induknya
 * tidak digeser; selain itu sudutnya yang dilihat, supaya sudut salinannya tetap di tempat.
 */
function travelled(kept: { e: SceneElement; was: SceneElement }[]): Point {
  const steps = kept.map(({ e, was }) => minus(anchorOf(e), anchorOf(was)));
  const along = (axis: 'x' | 'y') => {
    const [first = 0, ...rest] = steps.map((s) => s[axis]);
    if (rest.every((s) => Math.abs(s - first) < 0.1)) return first;
    if ([first, ...rest].some((s) => Math.abs(s) < 0.1)) return 0;
    const corner = (list: SceneElement[]) =>
      Math.min(...list.map((e) => num(e[axis]) + pointsOffset(e.points)[axis]));
    return corner(kept.map((k) => k.e)) - corner(kept.map((k) => k.was));
  };
  return { x: along('x'), y: along('y') };
}

/** Papan tanpa ini tidak perlu dihitung sama sekali. */
export const usesCopies = (elements: Elements): boolean =>
  elements.some((e) => customOf(e)[KEY] !== undefined);

/** Tanda dilepas; dipakai Komponen saya, yang berdiri sendiri di papan mana pun. */
export const withoutCopyMarks = (elements: SceneElement[]): SceneElement[] =>
  elements.map((e) => (customOf(e)[KEY] ? { ...e, ...withCustom(e, KEY, undefined) } : e));

/** Kenali salinan baru, kelompok yang dibongkar, dan benda baru di dalam induk. */
function recognize(elements: Elements, stamp: EditStamp, before: Elements | null): Elements {
  const mains = new Map<string, Set<string>>();
  const add = (of: string, root: string) => mains.set(of, (mains.get(of) ?? new Set()).add(root));
  for (const e of elements) {
    if (e.isDeleted) continue;
    for (const [of, m] of marksOf(e))
      if (m.main && settledMark(e, m) && (!m.g || groupsOf(e).includes(m.g))) add(of, rootOf(e, m));
  }
  // Dua induk hanya terjadi setelah potong-tempel lalu urungkan: yang lama yang dipakai.
  const chosen = new Map<string, string>();
  for (const [of, roots] of mains) {
    const old = roots.size > 1 && before ? readParts(before).get(of)?.main?.root : undefined;
    chosen.set(of, old && roots.has(old) ? old : ([...roots][0] ?? ''));
  }

  const next = elements.map((e) => {
    const marks = marksOf(e);
    if (e.isDeleted || marks.length === 0) return e;
    const groups = groupsOf(e);
    const kept = marks.flatMap(([of, m]): [string, Mark][] => {
      if (settledMark(e, m)) {
        const at = m.g ? groups.indexOf(m.g) : -1;
        if (m.g && at < 0) return [];
        const main = m.main && chosen.get(of) === rootOf(e, m);
        return [[of, { p: m.p, self: m.self, g: m.g, at, ...(main ? { main } : {}) }]];
      }
      const g = m.at >= 0 ? groups[m.at] : '';
      if (g === undefined) return [];
      const fresh = { p: m.p, self: e.id, g, at: m.at };
      // Digandakan di dalam kelompoknya sendiri: di induk berarti bagian baru.
      if (g && g === m.g)
        return m.main && chosen.get(of) === g ? [[of, { ...fresh, p: e.id, main: true }]] : [];
      // Induk yang dipotong lalu ditempel tetap menjadi induk.
      if (m.main && !chosen.has(of)) chosen.set(of, rootOf(e, fresh));
      const main = m.main && chosen.get(of) === rootOf(e, fresh);
      return [[of, { ...fresh, ...(main ? { main } : {}) }]];
    });
    const value = Object.fromEntries(kept);
    return same(value, rawMarks(e)) ? e : edited(e, withMarks(e, value), stamp);
  });

  const holders = [...chosen].map(([of, root]) => {
    const part = next.find((e) => !e.isDeleted && markOf(e, of)?.main);
    return { of, root, grouped: Boolean(part && markOf(part, of)?.g) };
  });
  const joined = next.map((e) => {
    if (e.isDeleted || isEffect(e)) return e;
    const added = holders.flatMap(({ of, root, grouped }): [string, Mark][] => {
      const at = grouped ? groupsOf(e).indexOf(root) : -1;
      const inside = grouped ? at >= 0 : str(e.containerId) === root;
      if (!inside || markOf(e, of)) return [];
      return [[of, { p: e.id, self: e.id, g: grouped ? root : '', at, main: true }]];
    });
    if (added.length === 0) return e;
    return edited(e, withMarks(e, { ...rawMarks(e), ...Object.fromEntries(added) }), stamp);
  });
  return joined.some((e, i) => e !== elements[i]) ? joined : elements;
}

interface Parts {
  root: string;
  parts: Map<string, SceneElement>;
}
interface Component {
  main: Parts | null;
  copies: Parts[];
}
/** Semua komponen di papan, dibaca sekali. Bagian salinan yang terhapus ikut, supaya bisa kembali. */
function readParts(elements: Elements): Map<string, Component> {
  const mains = new Map<string, Parts>();
  const copies = new Map<string, Map<string, Parts>>();
  for (const e of elements) {
    for (const [of, m] of marksOf(e)) {
      if (!settledMark(e, m)) continue;
      const root = rootOf(e, m);
      if (m.main) {
        if (e.isDeleted) continue;
        const main = mains.get(of) ?? { root, parts: new Map<string, SceneElement>() };
        main.parts.set(m.p, e);
        mains.set(of, main);
        continue;
      }
      const list = copies.get(of) ?? new Map<string, Parts>();
      const copy = list.get(root) ?? { root, parts: new Map<string, SceneElement>() };
      if (!e.isDeleted || !copy.parts.has(m.p)) copy.parts.set(m.p, e);
      copies.set(of, list.set(root, copy));
    }
  }
  return new Map(
    [...new Set([...mains.keys(), ...copies.keys()])].map((of) => [
      of,
      {
        main: mains.get(of) ?? null,
        copies: [...(copies.get(of)?.values() ?? [])].filter(({ parts }) =>
          [...parts.values()].some((e) => !e.isDeleted),
        ),
      },
    ]),
  );
}

const innerGroups = (e: SceneElement, of: string) =>
  groupsOf(e).slice(0, Math.max(0, markOf(e, of)?.at ?? 0));

/** Padanan id induk di satu salinan: elemen, kelompok, dan kelompok di dalamnya. */
function idsFor(of: string, copy: Parts, mains: Parts[]): Map<string, string> {
  const ids = new Map<string, string>();
  const groups: [string, string][] = [];
  for (const { root, parts } of mains) {
    ids.set(root, copy.root);
    for (const [p, e] of parts) {
      const own = copy.parts.get(p);
      // Id-nya ditentukan induknya, supaya dua perangkat membuat elemen yang sama.
      ids.set(e.id, own?.id ?? `${copy.root}~${p}`);
      const [from, to] = [innerGroups(e, of), own ? innerGroups(own, of) : []];
      from.forEach((g, i) => {
        const pair = from.length === to.length ? to[i] : undefined;
        if (pair) groups.unshift([g, pair]);
        else groups.push([g, `${copy.root}~${g}`]);
      });
    }
  }
  for (const [g, pair] of groups) if (!ids.has(g)) ids.set(g, pair);
  return ids;
}

function mapped(value: unknown, ids: ReadonlyMap<string, string>): unknown {
  if (typeof value === 'string') {
    const [kind, group = '', frame = ''] = value.split(':');
    const next = kind === 'group' ? ids.get(group) : undefined;
    return next ? `group:${next}:${frame}` : (ids.get(value) ?? value);
  }
  if (Array.isArray(value)) return value.map((v) => mapped(v, ids));
  if (!isRecord(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, v]) => [ids.get(key) ?? key, mapped(v, ids)]),
  );
}

/** Milik setiap elemen sendiri, atau dihitung terpisah di bawah. */
const OWN = new Set(
  'id version versionNonce updated index seed isDeleted x y groupIds frameId containerId boundElements startBinding endBinding customData locked opacity'.split(
    ' ',
  ),
);
const TEXT_KEYS = new Set(['text', 'originalText', 'width', 'height', 'autoResize']);
/** Isinya satu nilai per kelompok; salinan masih membawa kunci kelompok asalnya. */
const BY_GROUP = new Set(['lbGroupNames', 'lbLayouts', 'lbLinks']);
const OWN_CUSTOM = new Set([KEY, 'lbHidden', 'lbStart']);

const boundIds = (e: SceneElement) =>
  (Array.isArray(e.boundElements) ? (e.boundElements as unknown[]) : []).filter(isRecord);

interface Push {
  of: string;
  copy: Parts;
  now: Parts;
  ids: Map<string, string>;
  /** Jarak salinan dari induknya. */
  offset: Point;
}

/** Salinan satu bagian induk, siap ditaruh di salinannya. */
function cloned(e: SceneElement, p: string, { of, copy, ids, offset }: Push): SceneElement {
  const own = [...copy.parts.values()].find((x) => !x.isDeleted) as SceneElement;
  const at = markOf(own, of)?.at ?? -1;
  const inner = innerGroups(e, of).map((g) => ids.get(g) ?? g);
  const link = (value: unknown) =>
    isRecord(value) && ids.has(str(value.elementId)) ? mapped(value, ids) : null;
  const id = ids.get(e.id) as string;
  const others = marksOf(e)
    .filter(([key]) => key !== of)
    .map(([key, m]) => [key, { p: m.p, self: id, g: ids.get(m.g) ?? m.g, at: m.at }] as const);
  const mark: Mark = { p, self: id, g: at < 0 ? '' : copy.root, at: at < 0 ? -1 : inner.length };
  const custom = Object.entries(customOf(e))
    .filter(([key]) => key !== KEY && key !== 'lbStart')
    .map(([key, value]) => [key, mapped(value, ids)] as const);
  return {
    ...e,
    id,
    index: null,
    x: num(e.x) + offset.x,
    y: num(e.y) + offset.y,
    groupIds: [...inner, ...groupsOf(own).slice(Math.max(0, at))],
    frameId: own.frameId ?? null,
    ...('containerId' in e ? { containerId: ids.get(str(e.containerId)) ?? null } : {}),
    boundElements: boundIds(e)
      .filter((b) => ids.has(str(b.id)))
      .map((b) => mapped(b, ids)),
    ...('startBinding' in e ? { startBinding: link(e.startBinding) } : {}),
    ...('endBinding' in e ? { endBinding: link(e.endBinding) } : {}),
    customData: {
      ...Object.fromEntries(custom),
      [KEY]: { ...Object.fromEntries(others), [of]: mark },
    },
  };
}

/** Disembunyikan sebagian saja, bukan seluruh induknya atau bingkainya. */
function hidesPart(e: SceneElement, { now, ids }: Push): boolean {
  const by = hiddenMark(e)?.by;
  if (!by) return true;
  const [kind, group = ''] = by.split(':');
  const id = kind === 'group' ? group : by;
  return id !== now.root && ids.has(id);
}

/** Perubahan satu bagian induk, untuk bagian yang sama di salinan yang masih mengikutinya. */
function followed(
  part: SceneElement,
  old: SceneElement,
  now: SceneElement,
  shift: Point,
  push: Push,
): Custom {
  const { of, ids, offset } = push;
  const patch: Custom = {};
  const follows = (mine: unknown, was: unknown, is: unknown) =>
    !same(was, is) && same(mine ?? null, mapped(was, ids) ?? null);

  const ownText = old.type === 'text' && !same(part.originalText, old.originalText);
  for (const key of new Set([...Object.keys(old), ...Object.keys(now)])) {
    if (OWN.has(key) || (ownText && TEXT_KEYS.has(key))) continue;
    if (follows(part[key], old[key], now[key])) patch[key] = mapped(now[key], ids);
  }

  let custom = part;
  const put = (key: string, value: unknown) => {
    custom = { ...custom, ...withCustom(custom, key, value) };
    patch.customData = custom.customData;
  };
  const [was, is, mine] = [customOf(old), customOf(now), customOf(part)];
  for (const key of new Set([...Object.keys(was), ...Object.keys(is)])) {
    if (OWN_CUSTOM.has(key)) continue;
    if (!BY_GROUP.has(key)) {
      if (follows(mine[key], was[key], is[key])) put(key, mapped(is[key], ids));
      continue;
    }
    const [a, b] = [was[key], is[key]].map((v) => (isRecord(v) ? v : {})) as [Custom, Custom];
    for (const g of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const target = ids.get(g) ?? (g === 'self' ? g : null);
      const current = customOf(custom)[key];
      const values = isRecord(current) ? current : {};
      if (!target || !follows(values[target], a[g], b[g])) continue;
      const rest = Object.entries(values).filter(([k]) => k !== target);
      const next = b[g] === undefined ? rest : [...rest, [target, mapped(b[g], ids)] as const];
      put(key, next.length > 0 ? Object.fromEntries(next) : undefined);
    }
  }

  // Titik dan kurva bentuk pena satu kesatuan; ukuran salinan yang sudah lain tetap dipakai.
  if (isVector(now) && customOf(custom).lbPath !== mine.lbPath) {
    const scale = (key: 'width' | 'height') =>
      num(old[key]) > 0 ? num(part[key]) / num(old[key]) : 1;
    const [sx, sy] = [scale('width'), scale('height')];
    patch.points = (now.points as [number, number][]).map(([x, y]) => [x * sx, y * sy]);
    patch.width = num(now.width) * sx;
    patch.height = num(now.height) * sy;
  }

  const hidden = [hiddenMark(old), hiddenMark(now)];
  if (!same(hidden[0], hidden[1])) {
    if (
      hidesPart(old, push) &&
      hidesPart(now, push) &&
      follows(mine.lbHidden, was.lbHidden, is.lbHidden)
    ) {
      put('lbHidden', mapped(is.lbHidden, ids));
      patch.opacity = now.opacity;
      patch.locked = now.locked;
    }
  } else if (follows(part.opacity, old.opacity, now.opacity)) patch.opacity = now.opacity;

  const [from, to] = [innerGroups(old, of), innerGroups(now, of)];
  const mark = markOf(part, of);
  if (mark && !same(from, to) && same(innerGroups(part, of), mapped(from, ids))) {
    patch.groupIds = [
      ...to.map((g) => ids.get(g) ?? g),
      ...groupsOf(part).slice(Math.max(0, mark.at)),
    ];
    put(KEY, { ...rawMarks(custom), [of]: { ...mark, at: mark.at < 0 ? -1 : to.length } });
  }

  const [had, has] = [boundIds(old), boundIds(now)].map(
    (list) => new Set(list.map((b) => str(b.id))),
  );
  const joined = boundIds(now).filter((b) => ids.has(str(b.id)) && !had?.has(str(b.id)));
  const left = new Set(
    boundIds(old).flatMap((b) => (has?.has(str(b.id)) ? [] : [ids.get(str(b.id)) ?? ''])),
  );
  if (joined.length > 0 || left.size > 0) {
    const mineNow = boundIds(part).filter((b) => !left.has(str(b.id)));
    const known = new Set(mineNow.map((b) => str(b.id)));
    const extra = joined.map((b) => mapped(b, ids) as Custom).filter((b) => !known.has(str(b.id)));
    const value = [...mineNow, ...extra];
    if (!same(value, boundIds(part))) patch.boundElements = value;
  }

  // Titik diamnya yang digeser: teks di tengah yang tulisannya lain tetap di tengah.
  const moved = minus(minus(anchorOf(now), anchorOf(old)), shift);
  const mineAt = anchorOf(part);
  const step = near(minus(mineAt, anchorOf(old)), offset) ? moved : { x: 0, y: 0 };
  const grown = { ...part, ...patch };
  const share = shareOf(grown);
  const inset = pointsOffset(grown.points);
  const x = mineAt.x + step.x - inset.x - num(grown.width) * share.x;
  const y = mineAt.y + step.y - inset.y - num(grown.height) * share.y;
  if (!near({ x, y }, { x: num(part.x), y: num(part.y) })) Object.assign(patch, { x, y });
  return patch;
}

const orderOf = (parts: Map<string, SceneElement>, within: Map<string, unknown>) =>
  [...parts.keys()].filter((p) => within.has(p));

/** Kumpulkan hasilnya, lalu susun ulang tumpukannya bila perlu. */
class Board {
  private patched = new Map<string, SceneElement>();
  private after = new Map<string | null, SceneElement[]>();
  private slots = new Map<string, string>();
  constructor(
    private elements: Elements,
    private stamp: EditStamp,
  ) {}
  patch(e: SceneElement, change: Custom) {
    const current = this.patched.get(e.id) ?? e;
    const differs = Object.entries(change).some(([key, value]) => !same(current[key], value));
    if (differs) this.patched.set(e.id, edited(current, change, this.stamp));
  }
  /** `list` = urutan bagian dari belakang; yang belum ada di papan disisipkan di antaranya. */
  arrange(list: { element: SceneElement; isNew: boolean }[], reorder: boolean) {
    const present = list.filter((l) => !l.isNew).map((l) => l.element.id);
    if (reorder) {
      const at = new Map(this.elements.map((e, i) => [e.id, i]));
      const places = [...present].sort((a, b) => (at.get(a) ?? 0) - (at.get(b) ?? 0));
      places.forEach((place, i) => this.slots.set(place, present[i] ?? place));
    }
    list.forEach(({ element, isNew }, i) => {
      if (!isNew) return;
      const below = list.slice(0, i).findLast((l) => !l.isNew)?.element.id;
      const above = list.slice(i).find((l) => !l.isNew)?.element.id;
      const anchor = below ? `>${below}` : `<${above ?? ''}`;
      this.after.set(anchor, [...(this.after.get(anchor) ?? []), element]);
    });
  }
  result(): Elements {
    if (this.patched.size + this.after.size + this.slots.size === 0) return this.elements;
    const byId = new Map(this.elements.map((e) => [e.id, this.patched.get(e.id) ?? e]));
    const next = this.elements.flatMap((e) => {
      const here = byId.get(this.slots.get(e.id) ?? e.id) as SceneElement;
      return [
        ...(this.after.get(`<${here.id}`) ?? []),
        here,
        ...(this.after.get(`>${here.id}`) ?? []),
      ];
    });
    return next.length === this.elements.length && next.every((e, i) => e === this.elements[i])
      ? this.elements
      : next;
  }
}

/** Salinan di dalam salinan komponen lain menerima bagian barunya dari komponen itu. */
function insideCopy(copy: Parts, of: string, all: ReadonlyMap<string, Component>): boolean {
  const part = [...copy.parts.values()].find((e) => !e.isDeleted);
  const at = part ? (markOf(part, of)?.at ?? -1) : -1;
  return Boolean(
    part && marksOf(part).some(([key, m]) => !m.main && m.at > at && all.get(key)?.main),
  );
}

/** Isi salinan mengikuti perubahan induknya sejak `base`; `force` = samakan seluruhnya. */
function pushCopies(
  base: Elements,
  elements: Elements,
  stamp: EditStamp,
  force: { of: string; root: string } | null = null,
): Elements {
  const board = new Board(elements, stamp);
  const all = readParts(elements);
  const past = force ? all : readParts(base);
  for (const [of, { main: now, copies }] of all) {
    if (force && of !== force.of) continue;
    const old = past.get(of)?.main;
    if (!now || !old) continue;
    const kept = [...now.parts].flatMap(([p, e]) => {
      const was = old.parts.get(p);
      return was ? [{ e, was }] : [];
    });
    if (!force && kept.length === old.parts.size && kept.length === now.parts.size) {
      if (
        kept.every(({ e, was }) => e.version === was.version && e.versionNonce === was.versionNonce)
      )
        if (same(orderOf(old.parts, now.parts), orderOf(now.parts, old.parts))) continue;
    }
    const shift = travelled(kept);
    const reorder =
      Boolean(force) || !same(orderOf(old.parts, now.parts), orderOf(now.parts, old.parts));
    for (const copy of copies) {
      if (force && copy.root !== force.root) continue;
      const ids = idsFor(of, copy, [old, now]);
      const offset = common(
        [...copy.parts].flatMap(([p, e]) => {
          const was = old.parts.get(p);
          return was && !e.isDeleted ? [minus(anchorOf(e), anchorOf(was))] : [];
        }),
      );
      // Bagian baru diletakkan terhadap induk yang sekarang, yang mungkin baru saja digeser.
      const push: Push = { of, copy, now, ids, offset: minus(offset, shift) };
      const list: { element: SceneElement; isNew: boolean }[] = [];
      const nested = !force && insideCopy(copy, of, all);
      for (const [p, e] of now.parts) {
        const part = copy.parts.get(p);
        const was = old.parts.get(p);
        if (!part) {
          if ((was && !force) || nested) continue;
          const host = str(e.containerId) && ids.get(str(e.containerId));
          const taken = host && elements.some((x) => !x.isDeleted && x.containerId === host);
          if (!taken) list.push({ element: cloned(e, p, push), isNew: true });
          continue;
        }
        list.push({ element: part, isNew: false });
        const mark = markOf(part, of);
        if (force) board.patch(part, matched(part, cloned(e, p, push)));
        else if (part.isDeleted) {
          if (!was && mark?.gone) {
            const marks = { ...rawMarks(part), [of]: omit(mark, 'gone') };
            board.patch(part, { isDeleted: false, ...withMarks(part, marks) });
          }
        } else if (was) board.patch(part, followed(part, was, e, shift, { ...push, offset }));
      }
      for (const [p, e] of copy.parts) {
        if (force || now.parts.has(p) || !old.parts.has(p) || e.isDeleted) continue;
        const marks = { ...rawMarks(e), [of]: { ...markOf(e, of), gone: true } };
        board.patch(e, { isDeleted: true, ...withMarks(e, marks) });
      }
      if (reorder || list.some((l) => l.isNew)) board.arrange(list, reorder);
    }
  }
  return board.result();
}

/** Milik salinan yang tetap walau disamakan: namanya, dan halaman yang dibukanya saat diketuk. */
const KEPT_CUSTOM = ['lbName', 'lbGroupNames', 'lbLinks'];
function matched(part: SceneElement, clone: SceneElement): Custom {
  const mine = customOf(part);
  const kept = Object.fromEntries(
    KEPT_CUSTOM.flatMap((key) => (mine[key] === undefined ? [] : [[key, mine[key]]])),
  );
  const custom: Custom = { ...omit(customOf(clone), ...KEPT_CUSTOM), ...kept };
  // Kunci kelompok asal yang ikut tersalin tidak dihitung sebagai perbedaan.
  if (isRecord(mine.lbLayouts) && isRecord(custom.lbLayouts))
    custom.lbLayouts = { ...mine.lbLayouts, ...custom.lbLayouts };
  return {
    ...omit(clone, 'id', 'index', 'frameId', 'version', 'versionNonce', 'updated', 'seed'),
    customData: custom,
    isDeleted: false,
  };
}

/**
 * Salinan diikutkan ke induknya. `null` = tidak ada yang berubah. `before` = papan terakhir yang
 * sudah rapi; tanpa itu hanya tandanya yang dirapikan, karena tidak terlihat apa yang diubah.
 */
export function syncCopies(
  elements: Elements,
  stamp: EditStamp,
  before: Elements | null = null,
): SceneElement[] | null {
  if (!usesCopies(elements)) return null;
  let base = before;
  let now = recognize(elements, stamp, before);
  // Salinan di dalam induk lain: perubahannya diteruskan lagi ke salinan induk itu.
  for (let round = 0; base && round < 6; round += 1) {
    const next = recognize(pushCopies(base, now, stamp), stamp, now);
    if (next === now) break;
    base = now;
    now = next;
  }
  return now === elements ? null : [...now];
}

export interface ComponentReading {
  id: string;
  kind: 'main' | 'copy';
  copies: number;
  /** Lapisan induknya. */
  main: string;
  /** Salinan yang berbeda dari induknya. */
  changed: boolean;
}

/** Komponen yang seluruhnya adalah lapisan ini; `root` seperti `rootOf`. */
function rootMark(
  layer: Layer,
  elements: Elements,
): { of: string; mark: Mark; root: string } | null {
  if (layer.kind === 'frame') return null;
  const ids = new Set(layer.elementIds);
  /** Kelompok yang tinggal berisi satu benda tampil sebagai benda itu saja. */
  const whole = (g: string) =>
    elements.every((e) => e.isDeleted || !groupsOf(e).includes(g) || ids.has(e.id));
  for (const e of elements) {
    if (!ids.has(e.id) || (layer.kind === 'element' && e.id !== layer.id)) continue;
    for (const [of, mark] of marksOf(e)) {
      const fits = layer.groupId ? mark.g === layer.groupId : mark.g === '' || whole(mark.g);
      if (settledMark(e, mark) && fits) return { of, mark, root: rootOf(e, mark) };
    }
  }
  return null;
}
const layerOf = (elements: Elements, id: string) => findLayer(readLayers(elements), id)?.layer;

/** Bisa dijadikan induk: satu kelompok selain tabel, atau satu bentuk atau gambar. */
const SINGLES = new Set(['rectangle', 'ellipse', 'diamond', 'vector', 'image', 'formula']);
const canBeMain = (layer: Layer) =>
  layer.kind === 'group' ? layer.type !== 'table' : SINGLES.has(layer.type);

/** `null` = bukan komponen; `undefined` = tidak bisa dijadikan komponen. */
export function readComponent(
  elements: Elements,
  ids: readonly string[],
): ComponentReading | null | undefined {
  const [id = ''] = ids;
  if (ids.length !== 1) return undefined;
  const top = readLayers(elements);
  const layer = findLayer(top, id)?.layer;
  const found = layer ? rootMark(layer, elements) : null;
  const all = found && readParts(elements).get(found.of);
  const main = all?.main;
  if (!layer || !found || !main) return layer && canBeMain(layer) ? null : undefined;
  const { of, mark, root } = found;
  const part = [...main.parts.values()][0] as SceneElement;
  const holds = (l: Layer): Layer | undefined => {
    if (!l.elementIds.includes(part.id)) return undefined;
    if (rootMark(l, elements)?.root === main.root) return l;
    return l.children.map(holds).find((x) => x !== undefined);
  };
  return {
    id: of,
    kind: mark.main ? 'main' : 'copy',
    copies: all.copies.length,
    main: top.map(holds).find((l) => l !== undefined)?.id ?? part.id,
    changed:
      !mark.main && pushCopies(elements, elements, { nonce: 0, now: 0 }, { of, root }) !== elements,
  };
}

/** Lambang di Lapisan: kuncinya id kelompok, atau id bendanya. */
export function componentRoots(elements: Elements): Record<string, 'main' | 'copy'> {
  const roots = new Map<string, 'main' | 'copy'>();
  const alive = new Set<string>();
  const copies: [string, string][] = [];
  for (const e of elements) {
    if (e.isDeleted) continue;
    for (const [of, m] of marksOf(e)) {
      if (!settledMark(e, m)) continue;
      if (m.main) {
        roots.set(rootOf(e, m), 'main');
        alive.add(of);
      } else copies.push([of, rootOf(e, m)]);
    }
  }
  for (const [of, root] of copies) if (alive.has(of) && !roots.has(root)) roots.set(root, 'copy');
  return Object.fromEntries(roots);
}

export function makeMain(
  elements: Elements,
  id: string,
  stamp: EditStamp,
  newId: () => string,
): SceneElement[] | null {
  const layer = layerOf(elements, id);
  if (!layer || !canBeMain(layer) || readComponent(elements, [id])) return null;
  const old = rootMark(layer, elements)?.of;
  const ids = new Set(layer.elementIds);
  const of = newId();
  return elements.map((e) => {
    if (!ids.has(e.id)) return e;
    const g = layer.groupId ?? '';
    const mark: Mark = { p: e.id, self: e.id, g, at: g ? groupsOf(e).indexOf(g) : -1, main: true };
    const others = Object.entries(rawMarks(e)).filter(([key]) => key !== old);
    return edited(e, withMarks(e, { ...Object.fromEntries(others), [of]: mark }), stamp);
  });
}

/** Salinan dilepas dari induknya; untuk induk, semua salinannya ikut dilepas. */
export function releaseCopies(
  elements: Elements,
  id: string,
  stamp: EditStamp,
): SceneElement[] | null {
  const layer = layerOf(elements, id);
  const found = layer && rootMark(layer, elements);
  if (!found) return null;
  const { of, mark, root } = found;
  return elements.map((e) => {
    const m = markOf(e, of);
    if (!m || !(mark.main || rootOf(e, m) === root)) return e;
    const others = Object.entries(rawMarks(e)).filter(([key]) => key !== of);
    return edited(e, withMarks(e, Object.fromEntries(others)), stamp);
  });
}

/** Buang semua perbedaan satu salinan. `null` = sudah sama. */
export function matchMain(elements: Elements, id: string, stamp: EditStamp): SceneElement[] | null {
  const layer = layerOf(elements, id);
  const found = layer && rootMark(layer, elements);
  if (!found || found.mark.main) return null;
  const next = pushCopies(elements, elements, stamp, { of: found.of, root: found.root });
  return next === elements ? null : [...next];
}

/** Salinan baru dari induk atau salinan lain; tandanya dikenali oleh `syncCopies`. */
export function copyOf(
  elements: Elements,
  id: string,
  target: PlaceTarget,
  newId: () => string,
): SceneElement[] {
  const layer = layerOf(elements, id);
  if (!layer) return [];
  const own = new Set(layer.elementIds);
  const picked = elements.filter((e) => own.has(e.id));
  const box = unionBox(boxesOf(picked));
  const at = spotFor(box, 'flow', elements, target);
  const group = rootMark(layer, elements)?.mark.g ?? layer.groupId;
  const cut = (e: SceneElement) =>
    group ? groupsOf(e).slice(0, groupsOf(e).indexOf(group) + 1) : [];
  const ids = new Map(picked.flatMap((e) => [e.id, ...cut(e)]).map((old) => [old, newId()]));
  return picked.map((e) => {
    const custom = mapped(customOf(e), ids) as Custom;
    const link = (value: unknown) =>
      isRecord(value) && ids.has(str(value.elementId)) ? mapped(value, ids) : null;
    return {
      ...e,
      id: ids.get(e.id) as string,
      index: null,
      x: num(e.x) - box.x + at.x,
      y: num(e.y) - box.y + at.y,
      groupIds: cut(e).map((g) => ids.get(g) as string),
      frameId: target.frame?.id ?? null,
      ...('containerId' in e ? { containerId: ids.get(str(e.containerId)) ?? null } : {}),
      boundElements: boundIds(e)
        .filter((b) => ids.has(str(b.id)))
        .map((b) => mapped(b, ids)),
      ...('startBinding' in e ? { startBinding: link(e.startBinding) } : {}),
      ...('endBinding' in e ? { endBinding: link(e.endBinding) } : {}),
      customData: { ...custom, [KEY]: rawMarks(e) },
    };
  });
}
