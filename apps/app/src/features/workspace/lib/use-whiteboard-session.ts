import { cleanScene, type Scene, type SceneInput } from '@lazy-breaker/core';
import type { FlushResult } from '@lazy-breaker/db';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useData } from '@/app/data/data-context';
import { useWhiteboardSaver, type WhiteboardRow } from './hooks';
import { sceneSignature } from './scene-signature';

/** 06 §5: autosave lokal 1,5 detik; simpan ke server tiap 10 detik bila ada perubahan. */
export const DRAFT_DEBOUNCE_MS = 1_500;
/** Menggambar tanpa jeda tetap disimpan paling lambat selama ini. */
export const DRAFT_MAX_WAIT_MS = 5_000;
export const SERVER_INTERVAL_MS = 10_000;

export type SaveStatus = 'saved' | 'saving' | 'local' | 'offline' | 'pending' | 'error';

export type LoadState =
  { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; initial: Scene; fresh: boolean };

export interface ConflictNotice {
  copyId: string;
  title: string;
}

export interface SceneHandle {
  /** Ganti isi kanvas (versi server setelah konflik / perubahan perangkat lain). */
  replace(scene: Scene): void;
  /** Tanda isi kanvas saat ini, untuk membedakan perubahan sungguhan dari gulir/pilih. */
  signature(): number | null;
}

/**
 * Siklus simpan satu whiteboard di editor: muat (draf → cache → server), autosave draf,
 * simpan ke server berkala / saat ke latar belakang / saat keluar, tangani konflik dan
 * perubahan dari perangkat lain. Logika simpannya sendiri ada di penyimpan `packages/db`.
 */
export function useWhiteboardSession(
  row: WhiteboardRow,
  handle: SceneHandle,
  /** Dipanggil tiap perubahan isi sungguhan (untuk waktu aktif menyunting, 06 §8). */
  onEdit?: () => void,
) {
  const { db } = useData();
  const saver = useWhiteboardSaver();
  const id = row.id;
  const [load, setLoad] = useState<LoadState>({ kind: 'loading' });
  const [status, setStatus] = useState<SaveStatus>('saved');
  const [conflict, setConflict] = useState<ConflictNotice | null>(null);
  const [reloaded, setReloaded] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Perubahan terakhir yang belum masuk draf + timer debounce-nya.
  const pending = useRef<SceneInput | null>(null);
  const debounce = useRef<number | undefined>(undefined);
  const pendingSince = useRef(0);
  const isWaiting = () => debounce.current !== undefined;
  // Ada draf yang belum dikirim ke server.
  const unsent = useRef(false);
  // Versi server yang sedang ditampilkan editor.
  const shownVersion = useRef(row.version);
  const lastSignature = useRef<number | null>(null);
  const onEditRef = useRef(onEdit);
  useEffect(() => {
    onEditRef.current = onEdit;
  }, [onEdit]);

  useEffect(() => {
    if (!saver) return;
    // Objek, bukan variabel: analisis alur TS tidak melihat perubahan dari fungsi cleanup.
    const run = { cancelled: false };
    void (async () => {
      try {
        const draft = await db.whiteboard_drafts.get(id);
        const scene = (await saver.load(id)) as Scene;
        if (run.cancelled) return;
        unsent.current = draft !== undefined;
        setStatus(draft ? 'local' : 'saved');
        shownVersion.current = draft?.baseVersion ?? row.version;
        lastSignature.current = sceneSignature(scene);
        // Papan baru (belum pernah disimpan di mana pun) diisi template oleh editor.
        const fresh =
          !draft && row.version === 1 && row.scene_path === null && scene.elements.length === 0;
        setLoad({ kind: 'ready', initial: scene, fresh });
      } catch (error) {
        console.error('Gagal memuat whiteboard', error);
        if (!run.cancelled) setLoad({ kind: 'error' });
      }
    })();
    return () => {
      run.cancelled = true;
    };
    // Dimuat sekali per papan (dan saat "Coba lagi"); perubahan baris ditangani efek lain.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, saver, id, attempt]);

  const writeDraft = useCallback(async () => {
    window.clearTimeout(debounce.current);
    debounce.current = undefined;
    const scene = pending.current;
    if (!scene || !saver) return;
    pending.current = null;
    await saver.saveDraft(id, cleanScene(scene));
    unsent.current = true;
    // Perubahan baru yang masuk selagi draf ditulis memasang timer lagi.
    setStatus(isWaiting() ? 'saving' : 'local');
  }, [id, saver]);

  const applyServerScene = useCallback(
    async (version: number) => {
      if (!saver) return;
      const scene = (await saver.load(id)) as Scene;
      shownVersion.current = version;
      const signature = sceneSignature(scene);
      if (signature !== handle.signature()) {
        lastSignature.current = signature;
        handle.replace(scene);
        return true;
      }
      return false;
    },
    [handle, id, saver],
  );

  const handleResult = useCallback(
    async (result: FlushResult) => {
      switch (result.status) {
        case 'clean':
        case 'saved':
          if (result.status === 'saved') shownVersion.current = result.version;
          unsent.current = (await db.whiteboard_drafts.get(id)) !== undefined;
          setStatus(pending.current ? 'saving' : unsent.current ? 'local' : 'saved');
          return;
        case 'conflict-copy': {
          const copy = await db.rows('whiteboards').get(result.copyId);
          await applyServerScene(result.version);
          unsent.current = false;
          setStatus('saved');
          setConflict({ copyId: result.copyId, title: copy?.title ?? '' });
          return;
        }
        case 'offline':
          setStatus('offline');
          return;
        case 'pending':
          setStatus('pending');
          return;
        case 'failed':
          setStatus('error');
      }
    },
    [applyServerScene, db, id],
  );

  const flush = useCallback(async () => {
    if (!saver) return;
    await writeDraft();
    if (!unsent.current) return;
    setStatus('saving');
    try {
      await handleResult(await saver.flush(id));
    } catch (error) {
      console.error('Gagal menyimpan whiteboard', error);
      setStatus('error');
    }
  }, [handleResult, id, saver, writeDraft]);

  /** Dipanggil dari onChange Excalidraw. */
  const onSceneChange = useCallback(
    (scene: SceneInput) => {
      const signature = sceneSignature(scene);
      // Gulir, zoom, dan memilih juga memicu onChange; hanya perubahan isi yang disimpan.
      if (signature === lastSignature.current) return;
      lastSignature.current = signature;
      onEditRef.current?.();
      const now = performance.now();
      if (!pending.current) pendingSince.current = now;
      pending.current = scene;
      setReloaded(false);
      // Belum tersimpan di mana pun: jangan tetap tertulis "Tersimpan".
      setStatus('saving');
      window.clearTimeout(debounce.current);
      const wait = Math.min(DRAFT_DEBOUNCE_MS, pendingSince.current + DRAFT_MAX_WAIT_MS - now);
      debounce.current = window.setTimeout(() => void writeDraft(), Math.max(0, wait));
    },
    [writeDraft],
  );

  // Simpan ke server berkala, saat aplikasi ke latar belakang, dan saat editor ditutup
  // (termasuk tombol kembali Android, yang memakai history.back).
  useEffect(() => {
    if (load.kind !== 'ready') return;
    const timer = window.setInterval(() => {
      if (unsent.current || pending.current) void flush();
    }, SERVER_INTERVAL_MS);
    const onHidden = () => {
      if (document.visibilityState === 'hidden') void flush();
    };
    const onOnline = () => void flush();
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('online', onOnline);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('online', onOnline);
      void flush();
    };
  }, [load.kind, flush]);

  // Perangkat lain menyimpan versi baru (tertarik sync) dan di sini tidak ada perubahan
  // yang belum terkirim: tampilkan versi baru.
  useEffect(() => {
    if (load.kind !== 'ready' || row.version <= shownVersion.current) return;
    if (unsent.current || pending.current) return;
    void applyServerScene(row.version).then((changed) => {
      if (changed) setReloaded(true);
    });
  }, [applyServerScene, load.kind, row.version]);

  return {
    load,
    status,
    conflict,
    reloaded,
    onSceneChange,
    flush,
    dismissConflict: () => setConflict(null),
    dismissReloaded: () => setReloaded(false),
    retry: () => {
      setLoad({ kind: 'loading' });
      setAttempt((n) => n + 1);
    },
  };
}
