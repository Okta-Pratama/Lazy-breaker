import {
  fillFileData,
  withoutFileData,
  type DraftNote,
  type RowOf,
  type Scene,
} from '@lazy-breaker/core';
import type { LazyBreakerDb, WhiteboardDraft } from '../local/database';
import { hasPending } from '../local/outbox';
import {
  scenePath,
  WhiteboardRemoteError,
  type WhiteboardRemote,
  type WhiteboardRemoteErrorCode,
} from '../remote/whiteboard-remote';
import { createRepository } from '../repo/repository';

type BoardRow = RowOf<'whiteboards'>;

/** Path thumbnail baru per simpan (nama unik, sama seperti .blb). */
export const thumbnailPath = (userId: string, boardId: string, version: number, nonce: string) =>
  `${userId}/${boardId}/thumb-v${String(version)}-${nonce}.png`;

/** Hasil gabung per elemen: `conflicts` = id elemen yang berubah berbeda di dua tempat. */
export interface SceneMergeResult {
  scene: unknown;
  conflicts: readonly string[];
}

/**
 * Tempat mencatat perubahan terakhir saat halaman mati. Menulis draf ke Dexie butuh beberapa
 * langkah yang terputus bila halamannya langsung dimuat ulang, jadi tempat ini harus selesai
 * menulis seketika (sinkron). Penuh atau dilarang = diam saja; ini pengaman tambahan.
 */
export interface DraftRescue {
  write(id: string, note: DraftNote): void;
  read(id: string): DraftNote | null;
  remove(id: string): void;
  ids(): string[];
}

export interface WhiteboardSaverDeps {
  db: LazyBreakerDb;
  remote: WhiteboardRemote;
  userId: () => string;
  now: () => number;
  newId: (nowMs: number) => string;
  /** Bagian acak nama file .blb. */
  nonce: () => string;
  /** Format .blb (isi + metadata papan); implementasinya di core (Fase 5B). */
  codec: {
    encode(scene: unknown, meta: { title: string; template: string | null }): string;
    decode(body: string): unknown;
  };
  /** Gabung per elemen. `base` = isi server tempat draf berangkat, null bila tidak diketahui. */
  merge(base: unknown, local: unknown, server: unknown): SceneMergeResult;
  /** "Judul (salinan konflik, 7 Des 14.20)". */
  conflictTitle(title: string, nowMs: number): string;
  emptyScene(): unknown;
  /** Gambar di Storage (Fase 5D): diunggah sebelum .blb, dataURL diisi ulang saat memuat. */
  images?: {
    upload(board: BoardRow, scene: unknown): Promise<void>;
    hydrate(board: BoardRow, scene: unknown): Promise<unknown>;
  };
  /** PNG kecil untuk daftar whiteboard; null/error = simpan tanpa thumbnail baru. */
  thumbnail?: (scene: unknown) => Promise<Blob | null>;
  /**
   * Kirim antrean baris (sync) sekarang. Papan baru harus ada di server sebelum berkasnya:
   * tanpa ini berkasnya ditolak dan baru berhasil setelah sync berkala, puluhan detik kemudian.
   */
  pushRows?: () => Promise<unknown>;
  /** Isi papan sudah tersimpan di server (mis. gambar ulang sampul kartu). Tidak ditunggu. */
  onSaved?: (id: string) => void;
  rescue?: DraftRescue;
}

export type FlushResult =
  | { status: 'clean' }
  | { status: 'saved'; version: number }
  | { status: 'offline' }
  /** Papan belum ada di server (baris belum terkirim sync); coba lagi nanti. */
  | { status: 'pending' }
  | { status: 'conflict-copy'; copyId: string; version: number }
  | { status: 'failed'; code: WhiteboardRemoteErrorCode; message: string };

export interface MergedScene {
  /** Isi kanvas yang ikut digabung. */
  from: unknown;
  to: unknown;
}

export interface WhiteboardSaver {
  /**
   * Autosave lokal (tiap ±1,5 detik dari editor). Tidak menyentuh jaringan. `shownVersion` = versi
   * server yang tampil di kanvas; tanpa itu isinya dianggap berangkat dari versi terbaru.
   */
  saveDraft(id: string, scene: unknown, shownVersion?: number): Promise<void>;
  /**
   * Catat seketika isi yang belum jadi draf, saat halaman akan mati. `baseVersion` = versi server
   * yang sedang tampil. Catatannya hilang sendiri sesudah `saveDraft` berikutnya berhasil.
   */
  keep(id: string, scene: unknown, baseVersion: number): void;
  /**
   * Hasil gabung dengan perubahan perangkat lain yang belum tampil di kanvas, sekali ambil.
   * Pemanggilnya wajib langsung menampilkannya. Selama belum diambil, `saveDraft` menggabungkannya
   * sendiri: kanvas yang belum tahu ada benda baru tidak boleh dianggap menghapusnya.
   */
  takeMerged(id: string): MergedScene | null;
  hasMerged(id: string): boolean;
  /** Jadikan semua catatan yang tertinggal sebagai draf, supaya ikut terkirim ke server. */
  restore(): Promise<void>;
  /** Kirim draf ke server. Aman dipanggil berulang; panggilan untuk papan sama diantrekan. */
  flush(id: string): Promise<FlushResult>;
  /** Isi untuk editor: draf → cache versi terkini → unduh .blb → isi kosong. */
  load(id: string): Promise<unknown>;
  /**
   * Seperti `load`, untuk kanvas yang akan menyunting: isinya menjadi pijakan `saveDraft`.
   * `baseVersion` = versi dasar drafnya, `null` bila tidak ada draf.
   */
  open(id: string): Promise<{ scene: unknown; baseVersion: number | null }>;
}

/** Simpan → konflik → gabung diulang paling banyak sekian kali sebelum menyerah sementara. */
const MAX_ATTEMPTS = 3;
/** Draf terbaru bisa masih ditulis saat halaman mati, jadi pendahulunya ikut diingat. */
const OWN_DRAFTS_KEPT = 3;

function hasElements(scene: unknown): boolean {
  if (typeof scene !== 'object' || scene === null) return false;
  const elements = (scene as { elements?: unknown }).elements;
  return Array.isArray(elements) && elements.length > 0;
}

/**
 * Penyimpan isi whiteboard (About #79). Analoginya di Laravel: draf = form yang di-autosave ke
 * session, `flush` = submit dengan optimistic locking (kolom version) ke server; bila versi
 * server sudah maju, isi digabung per elemen, dan hanya bila elemen yang sama bentrok
 * draf disimpan sebagai papan salinan, jadi tidak ada coretan yang hilang.
 */
export function createWhiteboardSaver(deps: WhiteboardSaverDeps): WhiteboardSaver {
  const { db, remote } = deps;
  const boards = createRepository(db, 'whiteboards', deps);
  const inFlight = new Map<string, Promise<FlushResult>>();
  /** Gambar yang isinya sudah aman di perangkat atau Storage; tidak perlu dicatat ulang. */
  const storedFiles = new Map<string, Set<string>>();
  /** Lihat `takeMerged`. */
  const unseen = new Map<string, MergedScene & { draftAt?: string }>();
  /** Versi terakhir yang isinya sudah tampil di kanvas atau tercatat di `unseen`. */
  const settled = new Map<string, number>();
  /** `updatedAt` draf yang isinya sudah termasuk di kanvas halaman ini; yang lain dari tab lain. */
  const ownDrafts = new Map<string, string[]>();
  /** Penanda catatan yang ditulis halaman ini, belum menjadi draf. */
  const keptNotes = new Map<string, symbol>();

  /** Hapus file yang tidak lagi ditunjuk server; gagal hapus hanya menyisakan sampah. */
  async function removeQuietly(paths: (string | null | undefined)[]) {
    const list = paths.filter((p): p is string => typeof p === 'string');
    try {
      await remote.removeScenes(list);
    } catch {
      // Dibiarkan: file yatim tidak memengaruhi isi papan.
    }
  }

  async function serverScene(path: string | null, legacy: unknown): Promise<unknown> {
    if (path) return deps.codec.decode(await remote.downloadScene(path));
    return hasElements(legacy) ? legacy : deps.emptyScene();
  }

  async function markSaved(
    id: string,
    draft: WhiteboardDraft,
    version: number,
    path: string,
    thumb: string | null,
  ): Promise<string[]> {
    const previous = await db.transaction(
      'rw',
      [db.rows('whiteboards'), db.whiteboard_scene_cache, db.whiteboard_drafts],
      async () => {
        const row = await db.rows('whiteboards').get(id);
        const before =
          (await db.whiteboard_scene_cache.get(id))?.scenePath ?? row?.scene_path ?? null;
        const oldThumb = thumb ? (row?.thumbnail_path ?? null) : null;
        // Langsung ke Dexie, bukan lewat outbox: server sudah memegang nilai ini.
        await db
          .rows('whiteboards')
          .update(id, { version, scene_path: path, ...(thumb ? { thumbnail_path: thumb } : {}) });
        await db.whiteboard_scene_cache.put({ id, version, scenePath: path, scene: draft.scene });
        settled.set(id, version);
        const current = await db.whiteboard_drafts.get(id);
        if (current?.revision === draft.revision) {
          await db.whiteboard_drafts.delete(id);
        } else if (current) {
          // Disunting lagi selama menyimpan: sisa perubahan berangkat dari versi baru.
          await db.whiteboard_drafts.put({ ...current, baseVersion: version });
        }
        return [before, oldThumb];
      },
    );
    return previous.filter((p): p is string => p !== null && p !== path && p !== thumb);
  }

  /** Versi server sudah maju. 'retry' = draf sudah digabung & siap disimpan ulang. */
  async function resolveConflict(
    id: string,
    draft: WhiteboardDraft,
  ): Promise<FlushResult | 'retry'> {
    const meta = await remote.fetchMeta(id);
    if (!meta) return { status: 'pending' };
    const server = await serverScene(meta.scenePath, meta.legacyScene);
    const cache = await db.whiteboard_scene_cache.get(id);
    const base = cache?.version === draft.baseVersion ? cache.scene : null;
    const merged = deps.merge(base, draft.scene, server);
    const serverCache = { id, version: meta.version, scenePath: meta.scenePath, scene: server };

    if (merged.conflicts.length === 0) {
      await db.transaction('rw', [db.whiteboard_drafts, db.whiteboard_scene_cache], async () => {
        await db.whiteboard_scene_cache.put(serverCache);
        const current = await db.whiteboard_drafts.get(id);
        // Draf berubah selama menggabung: biarkan; percobaan berikutnya menggabung ulang.
        if (current?.revision === draft.revision) {
          // Isinya bukan lagi isi kanvas mana pun, jadi waktunya baru.
          const draftAt = new Date(deps.now()).toISOString();
          await db.whiteboard_drafts.put({
            ...current,
            scene: merged.scene,
            baseVersion: meta.version,
            updatedAt: draftAt,
          });
          const from = unseen.get(id)?.from ?? draft.scene;
          unseen.set(id, { from, to: merged.scene, draftAt });
        }
      });
      return 'retry';
    }

    const original = await boards.get(id);
    if (!original) return { status: 'pending' };
    const nowMs = deps.now();
    const copy = await boards.create({
      space_id: original.space_id,
      title: deps.conflictTitle(original.title, nowMs),
      scene: { elements: [], appState: {} },
      scene_path: null,
      thumbnail_path: null,
      template: original.template,
      version: 1,
      is_pinned: false,
      lock_user_id: null,
      lock_expires_at: null,
    });
    await db.transaction(
      'rw',
      [db.rows('whiteboards'), db.whiteboard_scene_cache, db.whiteboard_drafts],
      async () => {
        const current = (await db.whiteboard_drafts.get(id)) ?? draft;
        await db.whiteboard_drafts.put({
          id: copy.id,
          scene: current.scene,
          baseVersion: 1,
          revision: 1,
          updatedAt: new Date(nowMs).toISOString(),
        });
        await db.whiteboard_drafts.delete(id);
        // Kanvasnya masih isi salinan; yang digambar sebelum diganti ikut ke versi server.
        unseen.set(id, { from: unseen.get(id)?.from ?? current.scene, to: server });
        settled.set(id, meta.version);
        await db.whiteboard_scene_cache.put(serverCache);
        await db
          .rows('whiteboards')
          .update(id, { version: meta.version, scene_path: meta.scenePath });
      },
    );
    return { status: 'conflict-copy', copyId: copy.id, version: meta.version };
  }

  /** Thumbnail gagal dibuat tidak menghalangi simpan; gagal unggah (offline) tetap dilempar. */
  async function uploadThumbnail(id: string, draft: WhiteboardDraft): Promise<string | null> {
    if (!deps.thumbnail) return null;
    let blob: Blob | null;
    try {
      blob = await deps.thumbnail(draft.scene);
    } catch {
      blob = null;
    }
    if (!blob) return null;
    const path = thumbnailPath(deps.userId(), id, draft.baseVersion + 1, deps.nonce());
    await remote.uploadFile(path, blob, 'image/png');
    return path;
  }

  /** Belum pernah tersimpan di server dan barisnya masih antre. */
  async function isUnsent(row: BoardRow) {
    return row.version === 1 && row.scene_path === null && hasPending(db, 'whiteboards', row.id);
  }

  async function flushNow(id: string): Promise<FlushResult> {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      const draft = await db.whiteboard_drafts.get(id);
      if (!draft) return { status: 'clean' };
      const row = await boards.get(id);
      if (!row) return { status: 'pending' };
      if (attempt === 0 && deps.pushRows && (await isUnsent(row))) await deps.pushRows();

      const path = scenePath(deps.userId(), id, draft.baseVersion + 1, deps.nonce());
      let uploaded = false;
      let thumb: string | null = null;
      try {
        await deps.images?.upload(row, draft.scene);
        thumb = await uploadThumbnail(id, draft);
        await remote.uploadScene(
          path,
          deps.codec.encode(draft.scene, { title: row.title, template: row.template }),
        );
        uploaded = true;
        const version = await remote.save({
          id,
          scenePath: path,
          baseVersion: draft.baseVersion,
          thumbnailPath: thumb,
        });
        const previous = await markSaved(id, draft, version, path, thumb);
        if (previous.length > 0) await removeQuietly(previous);
        deps.onSaved?.(id);
        return { status: 'saved', version };
      } catch (error) {
        if (uploaded || thumb) await removeQuietly([uploaded ? path : null, thumb]);
        if (!(error instanceof WhiteboardRemoteError)) throw error;
        if (error.code === 'offline') return { status: 'offline' };
        if (error.code === 'not-found') return { status: 'pending' };
        if (error.code !== 'conflict') {
          return { status: 'failed', code: error.code, message: error.message };
        }
      }

      try {
        const resolved = await resolveConflict(id, draft);
        if (resolved !== 'retry') return resolved;
      } catch (error) {
        if (error instanceof WhiteboardRemoteError && error.code === 'offline') {
          return { status: 'offline' };
        }
        throw error;
      }
    }
    // Server terus berubah selama kita menggabung; draf tetap aman, coba di simpan berikutnya.
    return { status: 'pending' };
  }

  function rememberFiles(id: string, scene: unknown) {
    const known = storedFiles.get(id) ?? new Set<string>();
    for (const file of Object.values((scene as Partial<Scene>).files ?? {})) {
      if (file.dataURL) known.add(file.id);
    }
    storedFiles.set(id, known);
  }

  function rememberOwn(id: string, draftAt: string) {
    ownDrafts.set(id, [...(ownDrafts.get(id) ?? []), draftAt].slice(-OWN_DRAFTS_KEPT));
  }

  /** Catatan yang tertinggal dari halaman yang mati menjadi draf. */
  async function restoreNote(id: string) {
    const note = deps.rescue?.read(id);
    if (!note) return;
    const restored = await db.transaction(
      'rw',
      [db.whiteboard_drafts, db.rows('whiteboards'), db.whiteboard_scene_cache],
      async () => {
        const row = await db.rows('whiteboards').get(id);
        // Papannya belum tertarik ke perangkat ini: catatannya menunggu.
        if (!row) return false;
        if (row.deleted_at !== null) return true;
        const draft = await db.whiteboard_drafts.get(id);
        const cache = await db.whiteboard_scene_cache.get(id);
        const scene = fillFileData(
          note.scene,
          draft?.scene as Scene | undefined,
          cache?.scene as Scene | undefined,
        );
        const foreign = draft !== undefined && !note.drafts.includes(draft.updatedAt);
        await db.whiteboard_drafts.put({
          id,
          scene: foreign ? deps.merge(null, scene, draft.scene).scene : scene,
          baseVersion: draft?.baseVersion ?? note.baseVersion,
          revision: (draft?.revision ?? 0) + 1,
          updatedAt: new Date(deps.now()).toISOString(),
        });
        return true;
      },
    );
    if (restored) deps.rescue?.remove(id);
  }

  return {
    keep(id, scene, baseVersion) {
      if (!deps.rescue) return;
      keptNotes.set(id, Symbol(id));
      deps.rescue.write(id, {
        scene: withoutFileData(scene as Scene, storedFiles.get(id) ?? new Set()),
        baseVersion,
        drafts: ownDrafts.get(id) ?? [],
      });
    },

    hasMerged: (id) => unseen.has(id),

    takeMerged(id) {
      const merged = unseen.get(id);
      if (!merged) return null;
      unseen.delete(id);
      if (merged.draftAt) rememberOwn(id, merged.draftAt);
      return { from: merged.from, to: merged.to };
    },

    async restore() {
      for (const id of deps.rescue?.ids() ?? []) {
        // Halaman yang masih hidup menulis drafnya sendiri.
        if (!keptNotes.has(id)) await restoreNote(id);
      }
    },

    async saveDraft(id, scene, shownVersion) {
      // Diambil sebelum menulis: catatan yang dibuat selagi menulis berisi perubahan lebih baru.
      const note = keptNotes.get(id);
      const own = ownDrafts.get(id) ?? [];
      const at = new Date(deps.now()).toISOString();
      rememberOwn(id, at);
      await db.transaction('rw', [db.whiteboard_drafts, db.rows('whiteboards')], async () => {
        const current = await db.whiteboard_drafts.get(id);
        const version = current?.baseVersion ?? (await db.rows('whiteboards').get(id))?.version;
        if (version === undefined) throw new Error(`whiteboard ${id} tidak ditemukan`);
        // Barisnya bisa sudah maju karena perangkat lain, sedangkan kanvasnya belum diganti.
        const baseVersion =
          current || shownVersion === undefined
            ? version
            : Math.max(shownVersion, settled.get(id) ?? 0);
        const merged = unseen.get(id);
        const foreign = current !== undefined && !own.includes(current.updatedAt);
        let next = scene;
        if (merged || foreign) {
          next = deps.merge(merged?.from ?? null, scene, current?.scene ?? merged?.to).scene;
          // Disalin: elemen di kanvas diubah di tempat oleh Excalidraw.
          unseen.set(id, { from: structuredClone(scene), to: next });
        }
        await db.whiteboard_drafts.put({
          id,
          scene: next,
          baseVersion,
          revision: (current?.revision ?? 0) + 1,
          updatedAt: at,
        });
      });
      rememberFiles(id, scene);
      if (note && keptNotes.get(id) === note) {
        keptNotes.delete(id);
        deps.rescue?.remove(id);
      }
    },

    flush(id) {
      const previous = inFlight.get(id) ?? Promise.resolve();
      const next = previous.then(
        () => flushNow(id),
        () => flushNow(id),
      );
      inFlight.set(id, next);
      const cleanup = () => {
        if (inFlight.get(id) === next) inFlight.delete(id);
      };
      next.then(cleanup, cleanup);
      return next;
    },

    async load(id) {
      if (!keptNotes.has(id)) await restoreNote(id);
      return load(id, await db.whiteboard_drafts.get(id));
    },

    async open(id) {
      await restoreNote(id);
      const draft = await db.whiteboard_drafts.get(id);
      const scene = await load(id, draft);
      unseen.delete(id);
      ownDrafts.set(id, draft ? [draft.updatedAt] : []);
      return { scene, baseVersion: draft?.baseVersion ?? null };
    },
  };

  async function load(id: string, draft: WhiteboardDraft | undefined): Promise<unknown> {
    const stored = draft ? draft.scene : await loadSaved(id);
    const row = await db.rows('whiteboards').get(id);
    const scene = row && deps.images ? await deps.images.hydrate(row, stored) : stored;
    rememberFiles(id, scene);
    return scene;
  }

  async function loadSaved(id: string): Promise<unknown> {
    const row = await db.rows('whiteboards').get(id);
    const cache = await db.whiteboard_scene_cache.get(id);
    if (!row) return cache?.scene ?? deps.emptyScene();
    if (cache && cache.version === row.version) return cache.scene;
    if (!row.scene_path) {
      return hasElements(row.scene) ? row.scene : (cache?.scene ?? deps.emptyScene());
    }
    try {
      const scene = deps.codec.decode(await remote.downloadScene(row.scene_path));
      await db.whiteboard_scene_cache.put({
        id,
        version: row.version,
        scenePath: row.scene_path,
        scene,
      });
      return scene;
    } catch (error) {
      // Offline: isi terakhir yang diketahui lebih baik daripada papan kosong.
      if (cache && error instanceof WhiteboardRemoteError) return cache.scene;
      throw error;
    }
  }
}
