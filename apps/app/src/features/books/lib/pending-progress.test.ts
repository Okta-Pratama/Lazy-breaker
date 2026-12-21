import { newId } from '@lazy-breaker/core';
import { createRepository, LazyBreakerDb, type Repository } from '@lazy-breaker/db';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearPending,
  readJournal,
  recordPending,
  replayPending,
  type PendingProgress,
} from './pending-progress';
import { readOwnPosition } from './progress-store';

const USER = '0193a3b0-0000-7000-8000-0000000000aa';
const OTHER_USER = '0193a3b0-0000-7000-8000-0000000000bb';
const BOOK = '0193a3b0-0000-7000-8000-000000000101';

class MemoryStorage {
  map = new Map<string, string>();
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.map.set(key, value);
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
}

const entry = (over: Partial<PendingProgress> = {}): PendingProgress => ({
  location: 'page:5',
  percent: 63,
  isLast: false,
  deviceId: null,
  at: '2026-12-22T01:00:00.000Z',
  ...over,
});

let n = 0;
let db: LazyBreakerDb;
let repo: Repository<'reading_progress'>;
let storage: MemoryStorage;

beforeEach(async () => {
  db = new LazyBreakerDb(`lb-pending-progress-${String(++n)}`);
  await db.open();
  repo = createRepository(db, 'reading_progress', {
    now: () => Date.UTC(2026, 11, 22),
    newId,
    userId: () => USER,
  });
  storage = new MemoryStorage();
});

describe('jurnal progres baca', () => {
  it('menyimpan per pengguna, dan hanya menghapus entri yang posisinya sama', () => {
    recordPending(USER, BOOK, entry(), storage);
    expect(readJournal(storage, OTHER_USER)).toEqual({});

    recordPending(USER, BOOK, entry({ location: 'page:6' }), storage);
    // Simpan untuk page:5 baru selesai setelah posisi pindah ke page:6: page:6 tetap dijurnal.
    clearPending(USER, BOOK, 'page:5', storage);
    expect(readJournal(storage, USER)[BOOK]?.location).toBe('page:6');

    clearPending(USER, BOOK, 'page:6', storage);
    expect(readJournal(storage, USER)).toEqual({});
    expect(storage.map.size).toBe(0);
  });

  it('mengabaikan isi jurnal yang rusak', () => {
    storage.setItem(`lb:pending-progress:${USER}`, '{bukan json');
    expect(readJournal(storage, USER)).toEqual({});
    storage.setItem(
      `lb:pending-progress:${USER}`,
      JSON.stringify({ [BOOK]: { location: 5 }, other: entry() }),
    );
    expect(Object.keys(readJournal(storage, USER))).toEqual(['other']);
  });

  it('memutar ulang ke reading_progress + posisi perangkat ini, lalu jurnal kosong', async () => {
    recordPending(USER, BOOK, entry(), storage);

    expect(await replayPending({ userId: USER, kv: db.kv, repo, storage })).toBe(1);

    const rows = await repo.list((p) => p.book_id === BOOK);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      location: 'page:5',
      percent: 63,
      last_read_at: '2026-12-22T01:00:00.000Z',
    });
    expect(await readOwnPosition(db.kv, BOOK)).toEqual({ location: 'page:5', percent: 63 });
    expect(readJournal(storage, USER)).toEqual({});
  });

  it('tanpa localStorage tidak melakukan apa-apa', async () => {
    recordPending(USER, BOOK, entry(), null);
    expect(await replayPending({ userId: USER, kv: db.kv, repo, storage: null })).toBe(0);
    expect(await repo.list()).toEqual([]);
  });
});
