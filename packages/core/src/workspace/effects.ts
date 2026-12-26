import { z } from 'zod';
import type { Scene, SceneElement, SceneFile } from './blb';
import {
  customOf,
  edited,
  isRecord,
  num,
  pointsOffset,
  str,
  withCustom,
  type Custom,
  type EditStamp,
  type Elements,
} from './element';
import { isVector, mapLoops, pathData, readPath } from './vector';

/**
 * Gradasi, bayangan, dan sudut per pojok (06 §4.6). Excalidraw tidak bisa menggambarnya, jadi
 * bendanya tetap bentuk biasa (teks, panah, dan pegangan ukurannya tetap jalan) dan efeknya
 * digambar sebagai SVG di elemen gambar terkunci tepat di bawahnya. Gambar itu turunan: id dan
 * isinya ditentukan bendanya, jadi selalu bisa dibuat lagi dan dua perangkat menghasilkan yang sama.
 */
const colorSchema = z.string().regex(/^#[0-9a-f]{6}$/);
const effectsSchema = z.object({
  /** Dari warna isinya ke `to`; sudutnya seperti CSS (0 = ke atas, 90 = ke kanan). */
  gradient: z.object({ to: colorSchema, angle: z.number() }).optional(),
  shadow: z
    .object({
      x: z.number(),
      y: z.number(),
      blur: z.number().min(0),
      color: colorSchema,
      opacity: z.number().min(0).max(100),
    })
    .optional(),
  /** Kiri atas, kanan atas, kanan bawah, kiri bawah. */
  corners: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
  /** Latar bingkai; bentuk lain memakai warna isinya sendiri. */
  fill: colorSchema.optional(),
});
export type Effects = z.infer<typeof effectsSchema>;
export type Gradient = NonNullable<Effects['gradient']>;
export type Shadow = NonNullable<Effects['shadow']>;
export type Corners = NonNullable<Effects['corners']>;

export const EFFECT_PREFIX = 'fx-';
const SVG_MIME = 'image/svg+xml';
/** Excalidraw menggambar sudut paling besar seperempat sisi terpendek. */
const RADIUS_SHARE = 0.25;
const DEFAULT_RADIUS = 32;
const FRAME_RADIUS = 8;

/** Gambar efek buatan `syncEffects`, bukan isi papan. */
export const isEffect = (e: SceneElement) => typeof customOf(e).lbFxOf === 'string';
export const isEffectFile = (fileId: string) => fileId.startsWith(EFFECT_PREFIX);

const isShape = (e: SceneElement) =>
  e.type === 'rectangle' || e.type === 'ellipse' || e.type === 'diamond' || isVector(e);

export function effectsOf(e: SceneElement): Effects {
  if (!isShape(e) && e.type !== 'frame') return {};
  const parsed = effectsSchema.safeParse(customOf(e).lbFx);
  return parsed.success ? parsed.data : {};
}

/**
 * Warna yang digambar oleh gambar efek ditulis hampir tembus pandang di bendanya (`#rrggbb01`).
 * Warna aslinya tetap terbaca, dan Excalidraw tetap menganggap bagian dalamnya bisa dipegang.
 */
const GHOST = /^#[0-9a-f]{6}01$/;
export function realColor(color: unknown): string {
  const value = str(color);
  return GHOST.test(value) ? value.slice(0, 7) : value;
}
const ghostColor = (color: string) => (/^#[0-9a-f]{6}$/.test(color) ? `${color}01` : color);

/** Warna yang seharusnya tertulis di bendanya, sesuai efeknya. */
function paintOf(e: SceneElement, fx: Effects): Custom {
  if (!isShape(e)) return {};
  const fill = realColor(e.backgroundColor);
  const stroke = realColor(e.strokeColor);
  const vector = isVector(e);
  return {
    backgroundColor: fx.gradient || fx.corners || vector ? ghostColor(fill) : fill,
    strokeColor: fx.corners || vector ? ghostColor(stroke) : stroke,
  };
}

/** Perubahan untuk memasang efek; `{}` melepas semuanya. */
export function withEffects(e: SceneElement, fx: Effects): Custom {
  const kept = Object.fromEntries(
    Object.entries<unknown>(fx).filter(([, value]) => value !== undefined),
  );
  return {
    ...withCustom(e, 'lbFx', Object.keys(kept).length > 0 ? kept : undefined),
    ...paintOf(e, fx),
  };
}

/** Sudut yang benar-benar digambar Excalidraw. */
export function drawnRadius(e: SceneElement): number {
  const { roundness } = e;
  if (!isRecord(roundness)) return 0;
  const most = Math.min(num(e.width), num(e.height)) * RADIUS_SHARE;
  const radius = roundness.type === 3 ? Math.min(num(roundness.value, DEFAULT_RADIUS), most) : most;
  return Math.round(radius * 100) / 100;
}

const text = (value: number) => String(Math.round(value * 100) / 100 + 0);
const join = (...parts: (string | number)[]) =>
  parts.map((p) => (typeof p === 'number' ? text(p) : p)).join(' ');

/** Sama dengan CSS: sudut yang tidak muat diperkecil sebanding. */
export function fitCorners([a, b, c, d]: Corners, w: number, h: number): Corners {
  const scale = Math.min(1, w / (a + b), h / (b + c), w / (c + d), h / (d + a));
  const fit = (r: number) => Math.max(0, r) * (Number.isFinite(scale) ? scale : 1);
  return [fit(a), fit(b), fit(c), fit(d)];
}

/** Garis tepi yang sama persis dengan yang digambar Excalidraw, kecuali sudut per pojok. */
function outline(e: SceneElement, fx: Effects, w: number, h: number): string {
  if (isVector(e)) {
    const loops = readPath(e);
    // Sesudah dibalik, titiknya berada di kiri atau di atas `x`/`y`; gambarnya mulai dari nol.
    const { x: left, y: top } = pointsOffset(e.points);
    if (loops)
      return pathData(
        mapLoops(
          loops,
          (p) => ({ x: p.x - left, y: p.y - top }),
          (p) => p,
        ),
      );
    // Titiknya diubah aplikasi lain: garis kasarnya tetap terlihat.
    const points = (Array.isArray(e.points) ? (e.points as unknown[]) : []).filter(Array.isArray);
    return points
      .map(([x, y], i) => `${i ? 'L' : 'M'}${text(num(x) - left)} ${text(num(y) - top)}`)
      .join('');
  }
  if (e.type === 'ellipse') {
    const [rx, ry] = [w / 2, h / 2];
    return join(
      'M',
      0,
      ry,
      `A${text(rx)} ${text(ry)}`,
      '0 1 1',
      w,
      ry,
      `A${text(rx)} ${text(ry)}`,
      '0 1 1',
      0,
      ry,
      'Z',
    );
  }
  if (e.type === 'diamond') {
    const share = isRecord(e.roundness) ? 1 : 0;
    const [v, u] = [(w / 2) * RADIUS_SHARE * share, (h / 2) * RADIUS_SHARE * share];
    const [cx, cy] = [w / 2, h / 2];
    return [
      join('M', cx + v, u, 'L', w - v, cy - u, 'C', w, cy, w, cy, w - v, cy + u),
      join('L', cx + v, h - u, 'C', cx, h, cx, h, cx - v, h - u),
      join('L', v, cy + u, 'C', 0, cy, 0, cy, v, cy - u),
      join('L', cx - v, u, 'C', cx, 0, cx, 0, cx + v, u, 'Z'),
    ].join(' ');
  }
  if (fx.corners) {
    const [a, b, c, d] = fitCorners(fx.corners, w, h);
    const arc = (r: number, x: number, y: number) => join(`A${text(r)} ${text(r)}`, '0 0 1', x, y);
    return [
      join('M', a, 0, 'L', w - b, 0, arc(b, w, b)),
      join('L', w, h - c, arc(c, w - c, h)),
      join('L', d, h, arc(d, 0, h - d)),
      join('L', 0, a, arc(a, a, 0), 'Z'),
    ].join(' ');
  }
  const r = e.type === 'frame' ? Math.min(FRAME_RADIUS, w / 2, h / 2) : drawnRadius(e);
  return join(
    'M',
    r,
    0,
    'L',
    w - r,
    0,
    'Q',
    w,
    0,
    w,
    r,
    'L',
    w,
    h - r,
    'Q',
    w,
    h,
    w - r,
    h,
    'L',
    r,
    h,
    'Q',
    0,
    h,
    0,
    h - r,
    'L',
    0,
    r,
    'Q',
    0,
    0,
    r,
    0,
    'Z',
  );
}

/** Arah gradasi seperti `linear-gradient` di CSS: ujungnya tepat menyentuh pojok. */
function gradientLine(angle: number, w: number, h: number): string {
  const a = (angle * Math.PI) / 180;
  const [sin, cos] = [Math.sin(a), Math.cos(a)];
  const half = (Math.abs(w * sin) + Math.abs(h * cos)) / 2;
  const at = (side: number) => [w / 2 + sin * half * side, h / 2 - cos * half * side] as const;
  const [[x1, y1], [x2, y2]] = [at(-1), at(1)];
  return `x1="${text(x1)}" y1="${text(y1)}" x2="${text(x2)}" y2="${text(y2)}"`;
}

function dashes(e: SceneElement, width: number): string {
  if (e.strokeStyle === 'dashed') return ` stroke-dasharray="8 ${text(8 + width)}"`;
  if (e.strokeStyle === 'dotted') return ` stroke-dasharray="1.5 ${text(6 + width)}"`;
  return '';
}

/** SVG hanya berisi huruf biasa, jadi satu huruf = satu byte. */
export function base64(ascii: string): string {
  const digits = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < ascii.length; i += 3) {
    const left = ascii.length - i;
    const bits =
      (ascii.charCodeAt(i) << 16) |
      ((left > 1 ? ascii.charCodeAt(i + 1) : 0) << 8) |
      (left > 2 ? ascii.charCodeAt(i + 2) : 0);
    const digit = (shift: number) => digits.charAt((bits >> shift) & 63);
    out += digit(18) + digit(12) + (left > 1 ? digit(6) : '=') + (left > 2 ? digit(0) : '=');
  }
  return out;
}

/** Sidik isi 53 bit (cyrb53); cukup untuk membedakan gambar di satu papan. */
function hash(value: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    a = Math.imul(a ^ code, 2_654_435_761);
    b = Math.imul(b ^ code, 1_597_334_677);
  }
  a = Math.imul(a ^ (a >>> 16), 2_246_822_507) ^ Math.imul(b ^ (b >>> 13), 3_266_489_909);
  b = Math.imul(b ^ (b >>> 16), 2_246_822_507) ^ Math.imul(a ^ (a >>> 13), 3_266_489_909);
  return (4_294_967_296 * (2_097_151 & b) + (a >>> 0)).toString(16).padStart(14, '0');
}

export interface EffectImage {
  fileId: string;
  svg: string;
  dataURL: string;
  /** Kelebihan gambar di setiap sisi bendanya, untuk garis dan bayangan. */
  margin: number;
}

/** Gambar efek satu benda; `null` = tidak ada yang perlu digambar. */
export function effectImage(e: SceneElement): EffectImage | null {
  const fx = effectsOf(e);
  const [w, h] = [num(e.width), num(e.height)];
  const vector = isVector(e);
  // Garis pena yang lurus mendatar tidak punya tinggi, tetapi tetap harus terlihat.
  if (!vector && (w <= 0 || h <= 0 || Object.keys(fx).length === 0)) return null;
  const frame = e.type === 'frame';
  const fill = (frame ? fx.fill : realColor(e.backgroundColor)) || 'transparent';
  const stroke = realColor(e.strokeColor);
  const strokeWidth = frame ? 0 : num(e.strokeWidth, 1);
  // Isi bingkai dipotong di tepinya, jadi bayangan bingkai tidak akan terlihat.
  const shadow = frame ? undefined : fx.shadow;
  const open = vector && !readPath(e)?.some((loop) => loop.closed);
  const drawsFill =
    fill !== 'transparent' && !open && (frame || vector || fx.gradient || fx.corners);
  const drawsStroke =
    (vector || Boolean(fx.corners)) && !frame && stroke !== 'transparent' && strokeWidth > 0;
  if (!drawsFill && !drawsStroke && !shadow) return null;

  const spread = shadow ? shadow.blur * 1.5 + Math.max(Math.abs(shadow.x), Math.abs(shadow.y)) : 0;
  // Ukuran bentuk pena dihitung dari potongan lurusnya; puncak lengkungnya sedikit lebih luar.
  const bulge = vector ? 1 + Math.max(w, h) * 0.003 : 0;
  const margin = shadow || drawsStroke || vector ? Math.ceil(spread + strokeWidth / 2 + bulge) : 0;
  const path = outline(e, fx, w, h);
  /** Garis tepi di dalam garis tepi adalah lubang. */
  const rule = vector ? 'fill-rule="evenodd" ' : '';
  const [fullWidth, fullHeight] = [w + margin * 2, h + margin * 2];
  const area = `x="${text(-margin)}" y="${text(-margin)}" width="${text(fullWidth)}" height="${text(fullHeight)}"`;
  const defs: string[] = [];
  const body: string[] = [];
  if (shadow) {
    defs.push(
      `<filter id="s" filterUnits="userSpaceOnUse" ${area}><feGaussianBlur stdDeviation="${text(shadow.blur / 2)}"/></filter>`,
    );
    // Tanpa isi, bayangannya akan terlihat di dalam kotak; di CSS pun tidak begitu.
    const hollow = fill === 'transparent' && !vector;
    // Bentuk pena tanpa isi hanya berupa garis, jadi bayangannya juga garis.
    const line = vector && !drawsFill;
    if (hollow) {
      defs.push(
        `<mask id="m" maskUnits="userSpaceOnUse" ${area}><rect ${area} fill="#fff"/><path d="${path}" fill="#000"/></mask>`,
      );
    }
    const drop = `<path d="${path}" transform="translate(${text(shadow.x)} ${text(shadow.y)})" ${line ? `fill="none" stroke="${shadow.color}" stroke-width="${text(strokeWidth)}" stroke-opacity` : `${rule}fill="${shadow.color}" fill-opacity`}="${text(shadow.opacity / 100)}" filter="url(#s)"/>`;
    body.push(hollow ? `<g mask="url(#m)">${drop}</g>` : drop);
  }
  if (drawsFill) {
    if (fx.gradient) {
      defs.push(
        `<linearGradient id="g" gradientUnits="userSpaceOnUse" ${gradientLine(fx.gradient.angle, w, h)}><stop offset="0" stop-color="${fill}"/><stop offset="1" stop-color="${fx.gradient.to}"/></linearGradient>`,
      );
    }
    body.push(`<path d="${path}" ${rule}fill="${fx.gradient ? 'url(#g)' : fill}"/>`);
  }
  if (drawsStroke) {
    body.push(
      `<path d="${path}" fill="none" stroke="${stroke}" stroke-width="${text(strokeWidth)}"${dashes(e, strokeWidth)}${vector ? ' stroke-linecap="round" stroke-linejoin="round"' : ''}/>`,
    );
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${text(fullWidth)}" height="${text(fullHeight)}" viewBox="${text(-margin)} ${text(-margin)} ${text(fullWidth)} ${text(fullHeight)}"><defs>${defs.join('')}</defs>${body.join('')}</svg>`;
  return {
    fileId: `${EFFECT_PREFIX}${hash(svg)}`,
    svg,
    dataURL: `data:${SVG_MIME};base64,${base64(svg)}`,
    margin,
  };
}

const fileOf = ({ fileId, dataURL }: EffectImage): SceneFile => ({
  id: fileId,
  mimeType: SVG_MIME,
  dataURL,
  created: 0,
});

/** Semua gambar efek di papan; dibuat lagi saat memuat, jadi tidak pernah diunggah. */
export function effectFiles(elements: Elements): Scene['files'] {
  const files: Scene['files'] = {};
  for (const e of elements) {
    const image = e.isDeleted ? null : effectImage(e);
    if (image) files[image.fileId] = fileOf(image);
  }
  return files;
}

const NEW_IMAGE = {
  type: 'image',
  version: 0,
  versionNonce: 0,
  isDeleted: false,
  status: 'saved',
  scale: [1, 1],
  crop: null,
  strokeColor: 'transparent',
  backgroundColor: 'transparent',
  fillStyle: 'solid',
  strokeWidth: 1,
  strokeStyle: 'solid',
  roughness: 0,
  roundness: null,
  seed: 1,
  groupIds: [],
  boundElements: null,
  link: null,
  locked: true,
};

/**
 * Excalidraw baru memuat gambar yang dipakai elemen, dan menampilkan kotak abu selama memuatnya.
 * Elemen tak terlihat ini memuatnya lebih dulu; dibuang begitu gambarnya siap.
 */
export const effectPreload = (file: SceneFile): SceneElement => ({
  ...NEW_IMAGE,
  id: `${EFFECT_PREFIX}load-${file.id}`,
  x: 0,
  y: 0,
  width: 1,
  height: 1,
  angle: 0,
  opacity: 0,
  frameId: null,
  fileId: file.id,
  customData: { lbFxOf: '' },
});
export const isPreload = (e: SceneElement) => customOf(e).lbFxOf === '';

export interface EffectSync {
  /** `null` = semuanya sudah sesuai. */
  elements: SceneElement[] | null;
  /** Gambar yang harus dimuat dulu; panggil lagi setelah siap supaya papan tidak berkedip. */
  missing: SceneFile[];
}

/**
 * Samakan gambar efek dengan bendanya: letak, ukuran, urutan, dan isinya. `moving` = bendanya
 * sedang ditarik; gambar lama direntangkan dulu supaya tidak membuat berkas di setiap gerakan.
 */
export function syncEffects(
  elements: Elements,
  stamp: EditStamp,
  { ready, moving }: { ready: (fileId: string) => boolean; moving: boolean },
): EffectSync {
  const hosts = new Set(elements.filter((e) => !isEffect(e)).map((e) => e.id));
  const old = new Map<string, SceneElement>();
  const strays: SceneElement[] = [];
  for (const e of elements) {
    if (!isEffect(e)) continue;
    const host = str(customOf(e).lbFxOf);
    if (e.id === EFFECT_PREFIX + host && hosts.has(host)) old.set(host, e);
    else strays.push(e.isDeleted ? e : edited(e, { isDeleted: true }, stamp));
  }

  const missing = new Map<string, SceneFile>();
  const next: SceneElement[] = [];
  const firstChild = new Map<string, number>();
  const backdrops: { frame: string; image: SceneElement }[] = [];
  for (const source of elements) {
    if (isEffect(source)) continue;
    let e = source;
    const paint = moving || e.isDeleted ? {} : paintOf(e, effectsOf(e));
    if (Object.entries(paint).some(([key, value]) => str(e[key]) !== '' && e[key] !== value))
      e = edited(e, paint, stamp);
    const image = placed(e, old.get(e.id));
    if (e.type === 'frame') {
      if (image) backdrops.push({ frame: e.id, image });
      if (!firstChild.has(e.id)) firstChild.set(e.id, next.length);
    } else {
      const frame = str(e.frameId);
      if (frame && !firstChild.has(frame)) firstChild.set(frame, next.length);
      if (image) next.push(image);
    }
    next.push(e);
  }
  // Dari belakang, supaya letak yang sudah dihitung tidak bergeser.
  for (const { frame, image } of backdrops.sort(
    (a, b) => (firstChild.get(b.frame) ?? 0) - (firstChild.get(a.frame) ?? 0),
  )) {
    next.splice(firstChild.get(frame) ?? 0, 0, image);
  }
  next.push(...strays);
  const changed = next.length !== elements.length || next.some((e, i) => e !== elements[i]);
  return { elements: changed ? next : null, missing: [...missing.values()] };

  /** Gambar efek satu benda, sudah di letak yang benar. */
  function placed(host: SceneElement, current: SceneElement | undefined): SceneElement | null {
    const image = host.isDeleted ? null : effectImage(host);
    if (!image) {
      if (!current) return null;
      return current.isDeleted ? current : edited(current, { isDeleted: true }, stamp);
    }
    const reuse = current && !current.isDeleted ? current : null;
    const usable = reuse?.fileId === image.fileId || ready(image.fileId);
    if (!usable && !(moving && reuse)) missing.set(image.fileId, fileOf(image));
    if (!usable && !reuse) return current ?? null;
    const fresh = usable && !(moving && reuse && reuse.fileId !== image.fileId);
    const margin = fresh ? image.margin : num(customOf(reuse ?? host).lbFxMargin);
    const offset = pointsOffset(host.points);
    const wanted: Custom = {
      x: num(host.x) + offset.x - margin,
      y: num(host.y) + offset.y - margin,
      width: num(host.width) + margin * 2,
      height: num(host.height) + margin * 2,
      angle: num(host.angle),
      opacity: num(host.opacity, 100),
      frameId: host.type === 'frame' ? host.id : (host.frameId ?? null),
      groupIds: [],
      locked: true,
      isDeleted: false,
      fileId: fresh ? image.fileId : reuse?.fileId,
      customData: { lbFxOf: host.id, lbFxMargin: margin },
    };
    const base = current ?? { ...NEW_IMAGE, id: EFFECT_PREFIX + host.id };
    const differs = Object.entries(wanted).some(
      ([key, value]) => base[key] !== value && JSON.stringify(base[key]) !== JSON.stringify(value),
    );
    return differs ? edited(base, wanted, stamp) : base;
  }
}
