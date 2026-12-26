import { cleanScene, type Scene, type SceneFile } from './blb';
import { isEffectFile } from './effects';

/**
 * Gambar whiteboard di Storage (06 §5). Excalidraw 0.18 sudah memperkecil gambar yang
 * disisipkan ke sisi terpanjang 1440 px dan menolak > 4 MB, jadi batas ini hanya menjaga
 * gambar dari file impor (.excalidraw dari luar) agar tidak membebani kuota.
 */
export const IMAGE_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;
/** Thumbnail daftar whiteboard: sisi terpanjang maksimal (06 §5). */
export const THUMBNAIL_MAX_SIDE = 480;

/** Ukuran isi dataURL dalam byte (tanpa mendekode). */
export function dataUrlBytes(dataURL: string): number {
  const comma = dataURL.indexOf(',');
  if (!dataURL.startsWith('data:') || comma < 0) return 0;
  const body = dataURL.slice(comma + 1);
  if (!dataURL.slice(0, comma).endsWith(';base64')) return body.length;
  const padding = body.endsWith('==') ? 2 : body.endsWith('=') ? 1 : 0;
  return Math.floor((body.length * 3) / 4) - padding;
}

export interface UploadPlan {
  /** Siap diunggah: dipakai elemen, punya dataURL, belum ada di server. */
  upload: SceneFile[];
  /** Melebihi batas unggah: tetap di perangkat ini saja. */
  tooLarge: SceneFile[];
}

/** File gambar yang perlu diunggah ke Storage. `uploaded` = id file yang sudah tercatat. */
export function filesToUpload(scene: Scene, uploaded: ReadonlySet<string>): UploadPlan {
  const plan: UploadPlan = { upload: [], tooLarge: [] };
  for (const file of Object.values(cleanScene(scene).files)) {
    // Gambar efek dibuat lagi dari bendanya saat memuat.
    if (!file.dataURL || uploaded.has(file.id) || isEffectFile(file.id)) continue;
    if (dataUrlBytes(file.dataURL) > IMAGE_UPLOAD_MAX_BYTES) plan.tooLarge.push(file);
    else plan.upload.push(file);
  }
  return plan;
}

/** Id file yang dipakai elemen gambar tetapi isinya (dataURL) belum ada di scene. */
export function filesMissingData(scene: Scene): string[] {
  const missing: string[] = [];
  for (const element of scene.elements) {
    if (element.isDeleted || typeof element.fileId !== 'string') continue;
    const id = element.fileId;
    if (!scene.files[id]?.dataURL && !missing.includes(id)) missing.push(id);
  }
  return missing;
}

/** Scene tanpa isi gambar yang `known` (sudah tersimpan di tempat lain) dan tanpa isi gambar efek. */
export function withoutFileData(scene: Scene, known: ReadonlySet<string>): Scene {
  const files: Record<string, SceneFile> = {};
  for (const [id, file] of Object.entries(scene.files)) {
    const copy = { ...file };
    if (known.has(id) || isEffectFile(id)) delete copy.dataURL;
    files[id] = copy;
  }
  return { ...scene, files };
}

/** Isi gambar yang kosong diambil dari `sources`; yang disebut lebih dulu menang. */
export function fillFileData(scene: Scene, ...sources: (Scene | undefined)[]): Scene {
  const files: Record<string, SceneFile> = {};
  for (const [id, file] of Object.entries(scene.files)) {
    const dataURL = [scene, ...sources].map((s) => s?.files[id]?.dataURL).find(Boolean);
    files[id] = dataURL ? { ...file, dataURL } : file;
  }
  return { ...scene, files };
}

const EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'image/avif': 'avif',
};

/**
 * Nama file gambar di folder papan. Id file Excalidraw biasanya hash heksadesimal, tetapi
 * file impor bisa berisi apa saja; karakter di luar `[A-Za-z0-9._-]` diganti `_`.
 */
export function storageFileName(fileId: string, mimeType: string): string {
  const safe = fileId.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 100);
  return `img-${safe}.${EXTENSIONS[mimeType] ?? 'bin'}`;
}

const EXPORT_NAME_MAX = 80;

/** Nama file ekspor dari judul papan; aman di Windows, Android, dan web. */
export function exportFileName(title: string, extension: string, fallback: string): string {
  const base = title
    // Karakter terlarang di Windows + karakter kontrol.
    // eslint-disable-next-line no-control-regex
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-')
    .trim()
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, EXPORT_NAME_MAX)
    .trim();
  return `${base || fallback}.${extension}`;
}
