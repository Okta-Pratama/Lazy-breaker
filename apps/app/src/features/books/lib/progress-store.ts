import { finishState, type OwnPosition, type RowOf } from '@lazy-breaker/core';
import type { Repository } from '@lazy-breaker/db';

/**
 * Simpan posisi baca (07 §3.3). Satu baris `reading_progress` per buku (kunci alami
 * user+book → id deterministik, jadi dua perangkat tidak membuat baris ganda).
 * `device_id` dicatat supaya perangkat lain bisa menawarkan "lanjutkan dari…".
 */
export async function saveProgress(input: {
  repo: Repository<'reading_progress'>;
  bookId: string;
  location: string;
  percent: number;
  isLastPage: boolean;
  deviceId: string | null;
  nowIso: string;
}): Promise<RowOf<'reading_progress'>> {
  const { repo, bookId, location, percent, isLastPage, deviceId, nowIso } = input;
  const existing = (await repo.list((p) => p.book_id === bookId))[0];
  const autoFinish = finishState(percent, isLastPage) === 'auto';
  const finished_at = existing?.finished_at ?? (autoFinish ? nowIso : null);
  const patch = { location, percent, last_read_at: nowIso, device_id: deviceId, finished_at };
  if (existing) return repo.update(existing.id, patch);
  return repo.create({ book_id: bookId, ...patch });
}

/** Tandai selesai / belum selesai secara manual (detail buku, tawaran ≥ 98%). */
export async function setFinished(input: {
  repo: Repository<'reading_progress'>;
  bookId: string;
  finished: boolean;
  deviceId: string | null;
  nowIso: string;
}): Promise<void> {
  const { repo, bookId, finished, deviceId, nowIso } = input;
  const existing = (await repo.list((p) => p.book_id === bookId))[0];
  const finished_at = finished ? nowIso : null;
  if (existing) {
    await repo.update(existing.id, { finished_at });
    return;
  }
  await repo.create({
    book_id: bookId,
    location: null,
    percent: finished ? 100 : 0,
    last_read_at: null,
    device_id: deviceId,
    finished_at,
  });
}

/** Tawaran "lanjutkan dari halaman N / N%" untuk posisi yang ditulis perangkat lain. */
export interface ResumeOffer {
  location: string;
  percent: number;
  deviceName: string | null;
}

const ownKey = (bookId: string) => `reader:own:${bookId}`;

interface KvStore {
  get(key: string): Promise<{ key: string; value: unknown } | undefined>;
  put(entry: { key: string; value: unknown }): Promise<unknown>;
}

/** Posisi terakhir yang ditulis PERANGKAT INI (tidak disinkronkan; lihat resolveResume). */
export async function readOwnPosition(kv: KvStore, bookId: string): Promise<OwnPosition | null> {
  const entry = await kv.get(ownKey(bookId));
  const value = entry?.value as Partial<OwnPosition> | undefined;
  if (typeof value?.location !== 'string' || typeof value.percent !== 'number') return null;
  return { location: value.location, percent: value.percent };
}

export async function writeOwnPosition(
  kv: KvStore,
  bookId: string,
  position: OwnPosition,
): Promise<void> {
  await kv.put({ key: ownKey(bookId), value: position });
}
