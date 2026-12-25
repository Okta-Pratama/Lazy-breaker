import { z } from 'zod';

/**
 * Format `.blb` (board lazy breaker, About #79): JSON yang sama dengan `.excalidraw` ditambah
 * kunci `lazyBreaker` berisi metadata papan. Excalidraw mengabaikan kunci yang tidak dikenalnya,
 * jadi file `.blb` yang diganti ekstensinya tetap bisa dibuka di excalidraw.com.
 */
export const BLB_FORMAT_VERSION = 1;
export const BLB_SOURCE = 'lazy-breaker';

/** Hanya bagian yang dibutuhkan Lazy Breaker; kolom Excalidraw lainnya dibiarkan apa adanya. */
export const sceneElementSchema = z.looseObject({
  id: z.string().min(1),
  type: z.string().min(1),
  version: z.number().int().nonnegative(),
  versionNonce: z.number().int(),
  isDeleted: z.boolean(),
});
export type SceneElement = z.infer<typeof sceneElementSchema>;

export const sceneFileSchema = z.looseObject({
  id: z.string().min(1),
  mimeType: z.string().min(1),
  dataURL: z.string().optional(),
  created: z.number(),
});
export type SceneFile = z.infer<typeof sceneFileSchema>;

/** Lebih dari ini susah dicari dan bukan lagi palet. */
export const PROJECT_COLORS_MAX = 24;

/**
 * appState yang ikut disimpan: hanya pengaturan kanvas. Zoom, gulir, pilihan, dan tema
 * bergantung perangkat (tema mengikuti aplikasi), jadi tidak disimpan.
 */
const sceneAppStateSchema = z.object({
  viewBackgroundColor: z.string().optional(),
  gridSize: z.number().nullable().optional(),
  gridStep: z.number().optional(),
  gridModeEnabled: z.boolean().optional(),
  /** Warna proyek (06 §4.5): milik Lazy Breaker; Excalidraw mengabaikannya. */
  lbColors: z.array(z.string().max(32)).max(PROJECT_COLORS_MAX).optional(),
});
export type SceneAppState = z.infer<typeof sceneAppStateSchema>;
const APP_STATE_KEYS = Object.keys(sceneAppStateSchema.shape) as (keyof SceneAppState)[];

export interface Scene {
  elements: SceneElement[];
  appState: SceneAppState & Record<string, unknown>;
  files: Record<string, SceneFile>;
}

/** Scene dari editor/berkas; appState & files boleh belum ada. */
export interface SceneInput {
  elements: SceneElement[];
  appState?: Record<string, unknown>;
  files?: Record<string, SceneFile>;
}

export interface BlbMeta {
  title: string;
  template: string | null;
}

const blbMetaSchema = z.object({
  format: z.literal('blb'),
  formatVersion: z.number().int().min(1),
  title: z.string(),
  template: z.string().nullable(),
});

const fileSchema = z.object({
  type: z.literal('excalidraw'),
  version: z.number().optional(),
  source: z.string().optional(),
  elements: z.array(sceneElementSchema),
  appState: z.record(z.string(), z.unknown()).optional(),
  files: z.record(z.string(), sceneFileSchema).optional(),
  lazyBreaker: z.unknown().optional(),
});

export type BlbFormatErrorCode = 'not-json' | 'invalid' | 'newer-version';

export class BlbFormatError extends Error {
  constructor(
    readonly code: BlbFormatErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'BlbFormatError';
  }
}

export const emptyScene = (): Scene => ({ elements: [], appState: {}, files: {} });

export interface CleanOptions {
  /** Salinan di server: dataURL gambar dibuang karena gambar disimpan sendiri di Storage. */
  stripDataUrls?: boolean;
}

/**
 * Bentuk scene yang disimpan: tanpa elemen terhapus (tombstone), appState terpilih, dan hanya
 * file yang masih dipakai elemen gambar.
 */
export function cleanScene(scene: SceneInput, options: CleanOptions = {}): Scene {
  const elements = scene.elements.filter((e) => !e.isDeleted);
  const appState: Record<string, unknown> = {};
  const source = scene.appState ?? {};
  for (const key of APP_STATE_KEYS) {
    if (key in source) appState[key] = source[key];
  }
  const used = new Set(elements.flatMap((e) => (typeof e.fileId === 'string' ? [e.fileId] : [])));
  const files: Record<string, SceneFile> = {};
  for (const [id, file] of Object.entries(scene.files ?? {})) {
    if (!used.has(id)) continue;
    if (options.stripDataUrls) {
      const rest = { ...file };
      delete rest.dataURL;
      files[id] = rest;
    } else {
      files[id] = file;
    }
  }
  return { elements, appState, files };
}

/** Isi papan sebagai file `.excalidraw`, belum jadi teks. */
export function excalidrawFile(scene: Scene, options: CleanOptions = {}) {
  const { elements, appState, files } = cleanScene(scene, options);
  return {
    type: 'excalidraw',
    version: 2,
    source: BLB_SOURCE,
    elements,
    appState,
    files,
  } as const;
}

export function encodeBlb(scene: Scene, meta: BlbMeta, options: CleanOptions = {}): string {
  return JSON.stringify({
    ...excalidrawFile(scene, options),
    lazyBreaker: {
      format: 'blb',
      formatVersion: BLB_FORMAT_VERSION,
      title: meta.title,
      template: meta.template,
    },
  });
}

/** Baca `.blb` atau `.excalidraw`. `meta` null untuk file Excalidraw biasa. */
export function decodeBlb(body: string): { scene: Scene; meta: BlbMeta | null } {
  let raw: unknown;
  try {
    raw = JSON.parse(body);
  } catch (error) {
    throw new BlbFormatError('not-json', error instanceof Error ? error.message : String(error));
  }
  return readBlb(raw);
}

/** Seperti `decodeBlb`, untuk JSON yang sudah diurai (mis. bagian dari catatan lain). */
export function readBlb(raw: unknown): { scene: Scene; meta: BlbMeta | null } {
  const parsed = fileSchema.safeParse(raw);
  if (!parsed.success) throw new BlbFormatError('invalid', parsed.error.message);

  let meta: BlbMeta | null = null;
  if (parsed.data.lazyBreaker !== undefined) {
    const lb = blbMetaSchema.safeParse(parsed.data.lazyBreaker);
    if (!lb.success) throw new BlbFormatError('invalid', lb.error.message);
    if (lb.data.formatVersion > BLB_FORMAT_VERSION) {
      throw new BlbFormatError(
        'newer-version',
        `Format .blb versi ${String(lb.data.formatVersion)} belum didukung`,
      );
    }
    meta = { title: lb.data.title, template: lb.data.template };
  }

  // appState dari luar divalidasi per kunci; nilai bertipe salah dibuang, bukan menggagalkan file.
  const appState: Record<string, unknown> = {};
  for (const key of APP_STATE_KEYS) {
    const value = parsed.data.appState?.[key];
    if (value !== undefined && sceneAppStateSchema.shape[key].safeParse(value).success) {
      appState[key] = value;
    }
  }
  const scene = cleanScene({
    elements: parsed.data.elements,
    appState,
    files: parsed.data.files ?? {},
  });
  return { scene, meta };
}
