import type { Repository } from '@lazy-breaker/db';
import { useEffect, useState } from 'react';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { saveProgress, writeOwnPosition } from './progress-store';

/**
 * Jurnal posisi baca yang belum selesai disimpan.
 *
 * Menyimpan progres ke Dexie butuh beberapa langkah async. Saat pembaca keluar dari reader lalu
 * halaman langsung dimuat ulang/ditutup, langkah itu terputus dan posisi terakhir hilang. Jadi
 * posisi ditulis dulu ke `localStorage` (sinkron, selesai sebelum halaman mati), dihapus setelah
 * simpan berhasil, dan diputar ulang saat halaman Buku dibuka lagi.
 */
export interface PendingProgress {
  location: string;
  percent: number;
  isLast: boolean;
  deviceId: string | null;
  /** Kapan posisi ini dibaca (ISO UTC); dipakai sebagai `last_read_at` saat diputar ulang. */
  at: string;
}

type Journal = Record<string, PendingProgress>;

interface SyncStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const journalKey = (userId: string) => `lb:pending-progress:${userId}`;

function browserStorage(): SyncStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    // Akses localStorage bisa dilarang (mode privat ketat); progres tetap disimpan async.
    return null;
  }
}

function isPending(value: unknown): value is PendingProgress {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.location === 'string' &&
    typeof v.percent === 'number' &&
    typeof v.isLast === 'boolean' &&
    typeof v.at === 'string' &&
    (v.deviceId === null || typeof v.deviceId === 'string')
  );
}

export function readJournal(storage: SyncStorage, userId: string): Journal {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(journalKey(userId)) ?? '{}');
    if (typeof parsed !== 'object' || parsed === null) return {};
    return Object.fromEntries(
      Object.entries(parsed as Record<string, unknown>).filter(
        (entry): entry is [string, PendingProgress] => isPending(entry[1]),
      ),
    );
  } catch {
    return {};
  }
}

function writeJournal(storage: SyncStorage, userId: string, journal: Journal): void {
  try {
    if (Object.keys(journal).length === 0) storage.removeItem(journalKey(userId));
    else storage.setItem(journalKey(userId), JSON.stringify(journal));
  } catch {
    // Kuota penuh: jurnal hanya pengaman tambahan, simpan async tetap berjalan.
  }
}

export function recordPending(
  userId: string,
  bookId: string,
  entry: PendingProgress,
  storage: SyncStorage | null = browserStorage(),
): void {
  if (!storage) return;
  writeJournal(storage, userId, { ...readJournal(storage, userId), [bookId]: entry });
}

/** Hapus entri hanya jika masih sama dengan yang baru disimpan (posisi lebih baru tetap ada). */
export function clearPending(
  userId: string,
  bookId: string,
  location: string,
  storage: SyncStorage | null = browserStorage(),
): void {
  if (!storage) return;
  const journal = readJournal(storage, userId);
  if (journal[bookId]?.location !== location) return;
  writeJournal(
    storage,
    userId,
    Object.fromEntries(Object.entries(journal).filter(([id]) => id !== bookId)),
  );
}

interface KvStore {
  get(key: string): Promise<{ key: string; value: unknown } | undefined>;
  put(entry: { key: string; value: unknown }): Promise<unknown>;
}

/** Simpan semua entri jurnal ke Dexie. Entri yang gagal tetap di jurnal untuk dicoba lagi. */
export async function replayPending(input: {
  userId: string;
  kv: KvStore;
  repo: Repository<'reading_progress'>;
  storage?: SyncStorage | null;
}): Promise<number> {
  const storage = input.storage === undefined ? browserStorage() : input.storage;
  if (!storage) return 0;
  let saved = 0;
  for (const [bookId, entry] of Object.entries(readJournal(storage, input.userId))) {
    try {
      await writeOwnPosition(input.kv, bookId, {
        location: entry.location,
        percent: entry.percent,
      });
      await saveProgress({
        repo: input.repo,
        bookId,
        location: entry.location,
        percent: entry.percent,
        isLastPage: entry.isLast,
        deviceId: entry.deviceId,
        nowIso: entry.at,
      });
      clearPending(input.userId, bookId, entry.location, storage);
      saved += 1;
    } catch (error) {
      console.error('Gagal memutar ulang progres baca', error);
    }
  }
  return saved;
}

/**
 * Putar ulang jurnal saat halaman Buku dibuka. Mengembalikan `true` setelah selesai, supaya reader
 * baru dibuka dari posisi yang sudah tersimpan.
 */
export function useReplayPendingProgress(): boolean {
  const { db, session } = useData();
  const repo = useRepository('reading_progress');
  const userId = session?.userId ?? null;
  const [doneFor, setDoneFor] = useState<string | null>(null);
  useEffect(() => {
    if (!userId || !repo) return;
    let cancelled = false;
    void replayPending({ userId, kv: db.kv, repo }).finally(() => {
      if (!cancelled) setDoneFor(userId);
    });
    return () => {
      cancelled = true;
    };
  }, [db, repo, userId]);
  return userId === null || repo === null || doneFor === userId;
}
