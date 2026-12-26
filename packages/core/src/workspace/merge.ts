import { cleanScene, type Scene, type SceneElement, type SceneInput } from './blb';
import { EFFECT_PREFIX, isEffect } from './effects';

export interface MergeResult {
  scene: Scene;
  /** Id elemen yang diubah berbeda di dua tempat (atau diubah di satu tempat & dihapus di lain). */
  conflicts: string[];
}

/** Tanda isi elemen: Excalidraw menaikkan `version` dan mengacak `versionNonce` tiap perubahan. */
const signature = (e: SceneElement | undefined) =>
  e ? `${String(e.version)}:${String(e.versionNonce)}` : undefined;

/** Gambar efek mengikuti bendanya, jadi digabung belakangan. */
const live = (scene: Scene) =>
  new Map(scene.elements.filter((e) => !e.isDeleted && !isEffect(e)).map((e) => [e.id, e]));

/**
 * Gabung tiga arah per elemen (About #79), seperti `git merge` tetapi satuannya elemen
 * Excalidraw. `base` = isi server tempat draf lokal berangkat. Elemen yang tidak ada
 * (atau `isDeleted`) dianggap terhapus.
 *
 * Tanpa base (cache hilang), perubahan tidak bisa dibedakan dari "belum berubah", jadi
 * `version` yang lebih tinggi menang dan hanya versi sama-tapi-beda yang dianggap bentrok;
 * penghapusan di satu sisi tidak terdeteksi (elemen dipertahankan, tidak ada yang hilang).
 *
 * Teks terikat & wadahnya adalah elemen terpisah; bila hasilnya tidak konsisten,
 * `restore` Excalidraw saat memuat yang merapikannya.
 */
export function mergeScenes(base: Scene | null, local: Scene, server: Scene): MergeResult {
  const b = base ? live(base) : null;
  const l = live(local);
  const s = live(server);
  const conflicts: string[] = [];
  const picked = new Map<string, SceneElement>();

  for (const id of new Set([...s.keys(), ...l.keys()])) {
    const le = l.get(id);
    const se = s.get(id);
    let result: SceneElement | undefined;

    if (b) {
      const be = b.get(id);
      const localChanged = signature(le) !== signature(be);
      const serverChanged = signature(se) !== signature(be);
      if (!localChanged) result = se;
      else if (!serverChanged || signature(le) === signature(se)) result = le;
      else {
        conflicts.push(id);
        result = se;
      }
    } else if (!le || !se) {
      result = le ?? se;
    } else if (le.version !== se.version) {
      result = le.version > se.version ? le : se;
    } else {
      if (signature(le) !== signature(se)) conflicts.push(id);
      result = se;
    }

    if (result) picked.set(id, result);
  }

  // Gambar efek diambil dari sisi yang bendanya terpakai; yang kurang dibuat lagi oleh editor.
  for (const [scene, elements] of [
    [server, s],
    [local, l],
  ] as const) {
    for (const e of scene.elements) {
      const host = picked.get(e.id.slice(EFFECT_PREFIX.length));
      if (isEffect(e) && !e.isDeleted && host && elements.get(host.id) === host)
        picked.set(e.id, e);
    }
  }

  return {
    scene: {
      elements: order(picked, local, server),
      appState: { ...local.appState, ...mergeColors(base, local, server) },
      files: { ...server.files, ...local.files },
    },
    conflicts: conflicts.sort(),
  };
}

/**
 * Kanvas yang sedang terbuka mengikuti hasil gabungan `to`. `from` = isi kanvas yang dulu ikut
 * digabung, jadi yang digambar sesudahnya tetap ada. Tanpa ini kanvas tidak tahu ada benda dari
 * perangkat lain, dan simpanan berikutnya menghapusnya.
 */
export function catchUpCanvas(from: Scene, canvas: SceneInput, to: Scene): Scene {
  const { scene } = mergeScenes(from, cleanScene(canvas), to);
  const kept = new Set(scene.elements.map((e) => e.id));
  // Benda yang baru dihapus masih dibutuhkan Excalidraw untuk mengurungkannya.
  const removed = canvas.elements.filter((e) => e.isDeleted && !kept.has(e.id));
  const elements = [...scene.elements, ...removed];
  return { ...scene, elements: hasIndexes(elements) ? sortByIndex(elements) : elements };
}

/** Warna proyek yang hanya diubah di server tidak boleh tertimpa salinan lama di sini. */
function mergeColors(base: Scene | null, local: Scene, server: Scene): Scene['appState'] {
  const [b, l, s] = [base, local, server].map((scene) => scene?.appState.lbColors);
  const lbColors = l === undefined || (base && JSON.stringify(l) === JSON.stringify(b)) ? s : l;
  return lbColors ? { lbColors } : {};
}

const hasIndexes = (elements: SceneElement[]) => elements.every((e) => typeof e.index === 'string');

const sortByIndex = (elements: SceneElement[]) =>
  elements.sort((x, y) => {
    const xi = x.index as string;
    const yi = y.index as string;
    if (xi !== yi) return xi < yi ? -1 : 1;
    return x.id < y.id ? -1 : 1;
  });

function order(picked: Map<string, SceneElement>, local: Scene, server: Scene): SceneElement[] {
  const elements = [...picked.values()];
  // Excalidraw ≥ 0.18 menyimpan urutan sebagai index pecahan; bila lengkap, itu sumber urutan.
  if (hasIndexes(elements)) return sortByIndex(elements);

  // Tanpa index: urutan server, lalu elemen lokal yang belum ada disisipkan tepat setelah
  // tetangga sebelumnya di urutan lokal (atau di depan bila tidak ada tetangga).
  const result = server.elements.map((e) => e.id).filter((id) => picked.has(id));
  const placed = new Set(result);
  let previous: string | null = null;
  for (const { id } of local.elements) {
    if (!picked.has(id)) continue;
    if (!placed.has(id)) {
      const at = previous === null ? 0 : result.indexOf(previous) + 1;
      result.splice(at, 0, id);
      placed.add(id);
    }
    previous = id;
  }
  return result.map((id) => picked.get(id) as SceneElement);
}

export interface ConflictTitleOptions {
  /** Dipakai bila judul kosong. */
  fallback?: string;
  maxLength?: number;
}

/**
 * Judul papan salinan konflik: "Judul (salinan konflik, 7 Des 14.20)". Label (termasuk waktu)
 * dibuat aplikasi lewat i18n; di sini hanya penggabungan & pemotongan.
 */
export function conflictCopyTitle(
  title: string,
  label: string,
  { fallback = '', maxLength = 200 }: ConflictTitleOptions = {},
): string {
  const suffix = ` (${label})`;
  const head = title.trim() || fallback;
  if (head.length + suffix.length <= maxLength) return `${head}${suffix}`;
  const room = Math.max(0, maxLength - suffix.length - 1);
  return `${head.slice(0, room).trimEnd()}…${suffix}`;
}
