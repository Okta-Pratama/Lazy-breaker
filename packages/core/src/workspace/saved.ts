import { z } from 'zod';
import { sceneElementSchema, sceneFileSchema, type Scene, type SceneElement } from './blb';
import { withoutCopyMarks } from './copies';
import { isEffect } from './effects';
import { groupsOf, isRecord, str, type EditStamp, type Elements } from './element';
import { unionBox, unitsOf } from './inspect';
import { readLayers, renameLayer } from './layers';
import { boxesOf, boxOf, spotBeside, spotFor, type Box, type PlaceTarget } from './placement';
import { withoutStrayLinks } from './prototype';

/** Komponen saya (06 §4.7): salinan pilihan yang lepas dari papan asalnya. */
export const savedDesignSchema = z.object({
  width: z.number(),
  height: z.number(),
  /** Tempatnya di bingkai asal, supaya menu bawah kembali ke bawah. */
  spot: z.enum(['top', 'bottom', 'center']).optional(),
  elements: z.array(sceneElementSchema).min(1),
  files: z.record(z.string(), sceneFileSchema),
});
export type SavedDesign = z.infer<typeof savedDesignSchema>;

export const SAVED_NAME_MAX = 80;
/** Batas di database 500.000 byte; sisanya untuk pembungkus JSON. */
export const SAVED_MAX_BYTES = 480_000;

const refId = (value: unknown, key: string) => (isRecord(value) ? str(value[key]) : '');

/** `null` = tidak ada yang bisa disimpan. */
export function packDesign(
  elements: Elements,
  ids: readonly string[],
  files: Scene['files'],
): SavedDesign | null {
  const chosen = new Set(unitsOf(elements, ids).flatMap((u) => u.members.map((e) => e.id)));
  const picked = elements.filter((e) => chosen.has(e.id) && !e.isDeleted && !isEffect(e));
  if (picked.length === 0) return null;

  const box = unionBox(boxesOf(picked));
  const has = (id: string) => chosen.has(id);
  // Grup yang lebih besar dari pilihannya tidak ikut: di papan lain grup itu tidak ada.
  const whole = new Set(groupsOfAll(picked).filter((g) => isWhole(elements, chosen, g)));
  const copies = picked.map((e): SceneElement => {
    const bound = Array.isArray(e.boundElements) ? (e.boundElements as unknown[]) : [];
    return {
      ...e,
      // Urutan tumpukan dihitung ulang di papan tujuan.
      index: null,
      x: Number(e.x) - box.x,
      y: Number(e.y) - box.y,
      groupIds: groupsOf(e).filter((g) => whole.has(g)),
      frameId: has(str(e.frameId)) ? e.frameId : null,
      boundElements: bound.filter((b) => has(refId(b, 'id'))),
      // Panah yang menempel ke benda di luar pilihan menjadi panah biasa.
      ...('startBinding' in e
        ? { startBinding: has(refId(e.startBinding, 'elementId')) ? e.startBinding : null }
        : {}),
      ...('endBinding' in e
        ? { endBinding: has(refId(e.endBinding, 'elementId')) ? e.endBinding : null }
        : {}),
    };
  });
  const spot = spotIn(
    box,
    elements.find((e) => e.id === picked[0]?.frameId),
  );
  const used = new Set(copies.map((e) => str(e.fileId)));
  return {
    width: box.width,
    height: box.height,
    ...(spot ? { spot } : {}),
    elements: copies,
    files: Object.fromEntries(Object.entries(files).filter(([id]) => used.has(id))),
  };
}

function spotIn(box: Box, frame: SceneElement | undefined): SavedDesign['spot'] {
  const area = frame && boxOf(frame);
  if (!area) return undefined;
  const near = (a: number, b: number) => Math.abs(a - b) <= 1;
  if (box.width >= area.width - 1) {
    if (near(box.y, area.y)) return 'top';
    if (near(box.y + box.height, area.y + area.height)) return 'bottom';
  }
  const centered =
    near(box.x + box.width / 2, area.x + area.width / 2) &&
    near(box.y + box.height / 2, area.y + area.height / 2);
  return centered ? 'center' : undefined;
}

const groupsOfAll = (elements: Elements) => [...new Set(elements.flatMap(groupsOf))];
const isWhole = (elements: Elements, chosen: ReadonlySet<string>, group: string) =>
  elements.every(
    (e) => e.isDeleted || isEffect(e) || !groupsOf(e).includes(group) || chosen.has(e.id),
  );

/** Id bisa muncul di banyak kolom (grup, ikatan panah, tabel, nama lapisan), juga sebagai kunci. */
function withNewIds(value: unknown, ids: ReadonlyMap<string, string>, frame: string): unknown {
  if (typeof value === 'string') {
    // Penanda "disembunyikan oleh" memakai id lapisan kelompok: group:<kelompok>:<bingkai>.
    const [kind, group = '', inside = ''] = value.split(':');
    const next = kind === 'group' ? ids.get(group) : undefined;
    return next ? `group:${next}:${ids.get(inside) ?? frame}` : (ids.get(value) ?? value);
  }
  if (Array.isArray(value)) return value.map((v) => withNewIds(v, ids, frame));
  if (!isRecord(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, v]) => [ids.get(key) ?? key, withNewIds(v, ids, frame)]),
  );
}

/** Salinan siap taruh: id baru, satu kesatuan saat digeser, dan bernama di Lapisan. */
export function placeDesign(
  saved: SavedDesign,
  name: string,
  elements: Elements,
  target: PlaceTarget,
  newId: () => string,
  stamp: EditStamp,
): SceneElement[] {
  const ids = new Map<string, string>();
  for (const id of [...saved.elements.map((e) => e.id), ...groupsOfAll(saved.elements)])
    ids.set(id, newId());
  const hasFrame = saved.elements.some((e) => e.type === 'frame');
  // Bingkai tidak bisa berada di dalam bingkai lain.
  const place = hasFrame ? { ...target, frame: null } : target;
  const at =
    hasFrame && !target.at
      ? spotBeside(saved, elements, target.view)
      : spotFor(saved, saved.spot ?? 'flow', elements, place);
  const frameId = hasFrame ? null : (target.frame?.id ?? null);
  // Komponen saya berdiri sendiri: tidak mengikuti induk di papan asalnya.
  const copies = withoutStrayLinks(
    withoutCopyMarks(saved.elements).map((e) => ({
      ...(withNewIds(e, ids, frameId ?? '') as SceneElement),
      x: Number(e.x) + at.x,
      y: Number(e.y) + at.y,
    })),
    elements,
  );
  if (hasFrame) return copies;

  const group = newId();
  const whole =
    readLayers(copies).length > 1
      ? copies.map((e) => ({ ...e, groupIds: [...groupsOf(e), group] }))
      : copies;
  const [layer] = readLayers(whole);
  // Satu benda yang sudah diberi nama sendiri tetap memakai namanya.
  const keep = !layer || (layer.kind === 'element' && layer.name !== '');
  const named = keep ? whole : (renameLayer(whole, layer.id, name, stamp) ?? whole);
  return named.map((e) => ({ ...e, frameId }));
}
