import type { RowOf } from '@lazy-breaker/core';
import { useCallback, useEffect, useRef } from 'react';
import { useData } from '@/app/data/data-context';
import { currentDeviceId } from '@/app/data/device';
import { useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { clearPending, recordPending } from './pending-progress';
import { saveProgress, writeOwnPosition } from './progress-store';

const SAVE_DELAY_MS = 5000;

type Annotation = RowOf<'book_annotations'>;

/** Posisi reader saat ini dalam format `reading_progress`. */
export interface ReaderPosition {
  location: string;
  percent: number;
  /** Halaman/layar terakhir buku: menandai selesai otomatis (07 §3.3). */
  isLast: boolean;
}

/** Bookmark buku ini (satu per buku); yang terbaru menang jika ada sisa duplikat dari sync. */
export function latestBookmark(annotations: Annotation[]): Annotation | null {
  return (
    annotations
      .filter((a) => a.kind === 'bookmark')
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0] ?? null
  );
}

/**
 * Menyimpan progres baca (07 §3.3): 5 detik setelah posisi berhenti berubah, saat aplikasi
 * disembunyikan/ditutup, dan saat reader dilepas. Sekaligus memajukan bookmark ke posisi
 * terjauh (perilaku Insbook). Dipakai reader PDF dan EPUB.
 */
export function useReaderProgress({
  bookId,
  initialLocation,
  position,
  bookmark,
  advance,
}: {
  bookId: string;
  /** Posisi saat reader dibuka; tidak disimpan ulang jika pembaca belum bergerak. */
  initialLocation: string | null;
  position: ReaderPosition | null;
  bookmark: Annotation | null;
  /** Lokasi bookmark yang baru jika `current` lebih jauh dari bookmark; null = tetap. */
  advance: (bookmarkLocation: string, current: string) => string | null;
}) {
  const { db, session } = useData();
  const platform = usePlatform();
  const progressRepo = useRepository('reading_progress');
  const annotationRepo = useRepository('book_annotations');

  const deviceId = useRef<string | null>(null);
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    void currentDeviceId(platform, session.userId, Date.now()).then((id) => {
      if (!cancelled) deviceId.current = id;
    });
    return () => {
      cancelled = true;
    };
  }, [platform, session]);

  const savedLocation = useRef(initialLocation);
  // Buku yang baru pertama dibuka: posisi pertama dari reader (awal buku) bukan tanda mulai
  // membaca. Dijadikan patokan dan baru disimpan setelah pembaca berpindah.
  // Dideklarasikan sebelum efek simpan, jadi patokan sudah terpasang saat efek itu berjalan.
  const firstLocation = position?.location ?? null;
  useEffect(() => {
    if (savedLocation.current === null && firstLocation !== null) {
      savedLocation.current = firstLocation;
    }
  }, [firstLocation]);
  const latest = useRef({ position, bookmark, advance });
  useEffect(() => {
    latest.current = { position, bookmark, advance };
  }, [position, bookmark, advance]);

  const flush = useCallback(async () => {
    const { position: current, bookmark: mark, advance: next } = latest.current;
    if (!current || current.location === savedLocation.current || !progressRepo) return;
    // Ditandai sebelum menulis supaya flush yang bersamaan tidak menulis dua kali;
    // dikembalikan jika gagal supaya flush berikutnya (mis. saat keluar) mencoba lagi.
    const previous = savedLocation.current;
    savedLocation.current = current.location;
    const { location, percent } = current;
    const nowIso = new Date().toISOString();
    const userId = session?.userId ?? null;
    // Dicatat sinkron dulu: saat keluar reader lalu halaman langsung dimuat ulang, langkah async di
    // bawah bisa terputus. Jurnal ini diputar ulang saat halaman Buku dibuka lagi.
    if (userId) {
      recordPending(userId, bookId, {
        location,
        percent,
        isLast: current.isLast,
        deviceId: deviceId.current,
        at: nowIso,
      });
    }
    try {
      await writeOwnPosition(db.kv, bookId, { location, percent });
      await saveProgress({
        repo: progressRepo,
        bookId,
        location,
        percent,
        isLastPage: current.isLast,
        deviceId: deviceId.current,
        nowIso,
      });
      if (userId) clearPending(userId, bookId, location);
      if (mark && annotationRepo) {
        const moved = next(mark.location, location);
        if (moved !== null && moved !== mark.location) {
          await annotationRepo.update(mark.id, { location: moved });
        }
      }
    } catch (error) {
      savedLocation.current = previous;
      console.error('Gagal menyimpan progres baca', error);
    }
  }, [progressRepo, annotationRepo, db, bookId, session]);

  const location = position?.location ?? null;
  useEffect(() => {
    if (location === null || location === savedLocation.current) return;
    const timer = window.setTimeout(() => void flush(), SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [location, flush]);

  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);
  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === 'hidden') void flushRef.current();
    };
    const onPageHide = () => void flushRef.current();
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('pagehide', onPageHide);
      void flushRef.current();
    };
  }, []);

  return { deviceId };
}
