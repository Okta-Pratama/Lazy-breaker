import { newId, type RowOf } from '@lazy-breaker/core';
import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hasPulledOnce, LazyBreakerDb } from '../local/database';
import { enqueue, onLocalChange } from '../local/outbox';
import { FakeGateway } from '../testing';
import { FK_RETRY_LIMIT, SyncEngine } from './engine';
import { GatewayNetworkError } from './gateway';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const SPACE = '33333333-3333-4333-8333-333333333333';
let clock = Date.UTC(2026, 11, 1, 8, 0, 0);
const now = () => (clock += 1000);
const iso = (ms: number) => new Date(ms).toISOString();

function board(title: string, user = A): RowOf<'boards'> {
  const t = now();
  return {
    id: newId(t),
    user_id: user,
    title,
    description: null,
    color: null,
    position: 0,
    is_archived: false,
    space_id: SPACE,
    created_at: iso(t),
    updated_at: iso(t),
    deleted_at: null,
  };
}

function session(started: number): RowOf<'activity_sessions'> {
  return {
    id: newId(started),
    user_id: A,
    device_id: null,
    activity_type_id: '01938a6e-6c00-7000-8000-00000000aaaa',
    card_id: null,
    book_id: null,
    whiteboard_id: null,
    source: 'timer',
    started_at: iso(started),
    ended_at: null,
    paused_seconds: 0,
    active_seconds: null,
    note: null,
    focus_rating: null,
    space_id: SPACE,
    idle_seconds: 0,
    idle_kept_seconds: 0,
    created_at: iso(started),
    updated_at: iso(started),
    deleted_at: null,
  };
}

/** Tulis baris lokal + antre di outbox, seperti yang dilakukan repository. */
async function writeLocal<T extends 'boards' | 'activity_sessions'>(
  db: LazyBreakerDb,
  table: T,
  row: RowOf<T>,
) {
  await db.transaction('rw', [db.table(table), db.outbox], async () => {
    await db.table(table).put(row);
    await enqueue(db, table, row.id, now());
  });
}

let db: LazyBreakerDb;
let gateway: FakeGateway;
let engine: SyncEngine;
let dbCount = 0;

beforeEach(async () => {
  db = new LazyBreakerDb(`lb-test-${String(++dbCount)}`);
  await db.open();
  gateway = new FakeGateway({ userId: A });
  engine = new SyncEngine({ db, gateway, now });
});

afterEach(async () => {
  await db.delete();
});

describe('SyncEngine', () => {
  it('idle menunggu sync yang sedang berjalan tanpa memulai sync baru', async () => {
    await expect(engine.idle()).resolves.toBeUndefined();
    expect(engine.getStatus().state).not.toBe('syncing');

    let finished = false;
    void engine.syncNow().then(() => {
      finished = true;
    });
    await engine.idle();
    expect(finished).toBe(true);
    expect(engine.getStatus().state).not.toBe('syncing');
  });

  it('syncNow saat sync berjalan menjalankan sync sekali lagi sesudahnya (perubahan di tengah ikut terkirim)', async () => {
    // Perubahan lokal dibuat saat sync pertama sudah di fase pull (push-nya sudah lewat).
    const row = board('Dibuat di tengah sync');
    let second: Promise<unknown> | undefined;
    let third: Promise<unknown> | undefined;
    const original = gateway.pullSince.bind(gateway);
    gateway.pullSince = async (...args) => {
      if (!second) {
        gateway.pullSince = original;
        await writeLocal(db, 'boards', row);
        second = engine.syncNow();
        third = engine.syncNow();
      }
      return original(...args);
    };
    const first = engine.syncNow();
    await first;
    expect(second).toBe(third); // digabung: cukup satu sync tambahan
    await first;
    await second;
    expect(await db.outbox.count()).toBe(0);
    expect(gateway.rows('boards').some((r) => r.id === row.id)).toBe(true);
  });

  it('idle tetap selesai walau sync yang ditunggu gagal', async () => {
    gateway.setOnline(false);
    void engine.syncNow();
    await expect(engine.idle()).resolves.toBeUndefined();
  });

  it('push lalu pull: outbox kosong dan baris lokal memakai updated_at server', async () => {
    const row = board('Papan Kuliah');
    await writeLocal(db, 'boards', row);

    const report = await engine.syncNow();

    expect(report.pushed).toBe(1);
    expect(await db.outbox.count()).toBe(0);
    const server = gateway.get('boards', row.id);
    expect(server?.title).toBe('Papan Kuliah');
    const local = await db.rows('boards').get(row.id);
    expect(local?.updated_at).toBe(server?.updated_at);
  });

  it('perubahan dari perangkat lain muncul setelah pull', async () => {
    const remote = board('Dari laptop');
    gateway.serverWrite('boards', remote);

    await engine.syncNow();

    expect((await db.rows('boards').get(remote.id))?.title).toBe('Dari laptop');
  });

  it('pull tidak menimpa edit offline yang masih antre, lalu edit lokal menang setelah push', async () => {
    const row = board('Awal');
    gateway.serverWrite('boards', row);
    await engine.syncNow();

    // Offline: edit lokal; sementara itu perangkat lain juga mengubah baris yang sama.
    await writeLocal(db, 'boards', { ...row, title: 'Edit offline' });
    gateway.serverWrite('boards', { ...row, title: 'Edit perangkat lain' });

    await engine.pull();
    expect((await db.rows('boards').get(row.id))?.title).toBe('Edit offline');

    await engine.syncNow();
    expect(gateway.get('boards', row.id)?.title).toBe('Edit offline');
    expect((await db.rows('boards').get(row.id))?.title).toBe('Edit offline');
  });

  it('tidak melewatkan baris ber-updated_at kembar di batas batch', async () => {
    gateway.freezeClock();
    const rows = [board('Satu'), board('Dua'), board('Tiga')];
    for (const r of rows) gateway.serverWrite('boards', r);
    engine = new SyncEngine({ db, gateway, now, pullBatchSize: 2 });

    await engine.pull();

    expect(await db.rows('boards').count()).toBe(3);
  });

  it('cursor yang dikirim ke server selalu berisi uuid valid (kolom pk bertipe uuid di Postgres)', async () => {
    gateway.serverWrite('boards', board('Pertama'));
    await engine.pull();
    const seen: string[] = [];
    const original = gateway.pullSince.bind(gateway);
    gateway.pullSince = (table, cursor, limit, meta) => {
      if (cursor) seen.push(cursor.id);
      return original(table, cursor, limit, meta);
    };

    await engine.pull();

    expect(seen.length).toBeGreaterThan(0);
    for (const id of seen) {
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    }
  });

  it('tetap menarik baris yang commit terlambat dengan updated_at sedikit di belakang cursor', async () => {
    gateway.serverWrite('boards', board('Sudah ditarik'));
    await engine.pull();

    // Transaksi lain mulai lebih dulu tetapi baru commit sekarang: updated_at-nya 2 detik lebih lama.
    const late = board('Commit terlambat');
    gateway.serverWriteLate('boards', late, 2000);
    await engine.pull();

    expect((await db.rows('boards').get(late.id))?.title).toBe('Commit terlambat');
  });

  it('error permanen masuk outbox_dead tanpa memblokir baris lain', async () => {
    const ok = board('Boleh');
    const forbidden = board('Milik orang lain', B); // RLS menolak user_id pengguna lain
    await writeLocal(db, 'boards', forbidden);
    await writeLocal(db, 'boards', ok);

    const report = await engine.syncNow();

    expect(report.dead).toBe(1);
    expect(gateway.get('boards', ok.id)).toBeDefined();
    expect(await db.outbox.count()).toBe(0);
    const dead = await db.outbox_dead.toArray();
    expect(dead).toHaveLength(1);
    expect(dead[0]?.rowId).toBe(forbidden.id);
    expect(dead[0]?.code).toBe('42501');
  });

  it('error sementara tetap di outbox dengan attempts bertambah', async () => {
    await writeLocal(db, 'boards', board('Nanti'));
    gateway.failTransientOnce();

    await engine.syncNow();

    const [entry] = await db.outbox.toArray();
    expect(entry?.attempts).toBe(1);
    expect(await db.outbox_dead.count()).toBe(0);
  });

  it('FK 23503 (induk belum ada di server) dicoba lagi, baru masuk outbox_dead setelah batas', async () => {
    const child = board('Anak');
    await writeLocal(db, 'boards', child);
    gateway.failWith('23503', { permanent: true, times: FK_RETRY_LIMIT });

    for (let i = 1; i < FK_RETRY_LIMIT; i++) {
      await engine.syncNow();
      expect(await db.outbox_dead.count()).toBe(0);
      expect((await db.outbox.toArray())[0]?.attempts).toBe(i);
    }
    await engine.syncNow();
    expect(await db.outbox.count()).toBe(0);
    expect((await db.outbox_dead.toArray())[0]?.code).toBe('23503');
  });

  it('FK 23503 yang pulih (induk akhirnya terkirim) tetap terkirim', async () => {
    const child = board('Anak');
    await writeLocal(db, 'boards', child);
    gateway.failWith('23503', { permanent: true, times: 2 });

    await engine.syncNow();
    await engine.syncNow();
    await engine.syncNow();

    expect(gateway.get('boards', child.id)).toBeDefined();
    expect(await db.outbox.count()).toBe(0);
    expect(await db.outbox_dead.count()).toBe(0);
  });

  it('dua sesi berjalan dari dua perangkat: yang lama dihentikan tepat saat sesi baru mulai', async () => {
    const older = session(Date.UTC(2026, 11, 1, 9, 0, 0));
    const newer = session(Date.UTC(2026, 11, 1, 9, 30, 0));
    gateway.serverWrite('activity_sessions', older); // perangkat lain, sudah tersinkron
    await writeLocal(db, 'activity_sessions', newer); // perangkat ini, offline

    await engine.syncNow();

    const running = gateway.rows('activity_sessions').filter((s) => s.ended_at === null);
    expect(running.map((s) => s.id)).toEqual([newer.id]);
    expect(gateway.get('activity_sessions', older.id)?.ended_at).toBe(newer.started_at);
    expect(await db.outbox.count()).toBe(0);
  });

  it('soft delete tersinkron sebagai deleted_at', async () => {
    const row = board('Hapus aku');
    await writeLocal(db, 'boards', row);
    await engine.syncNow();

    await writeLocal(db, 'boards', { ...row, deleted_at: iso(now()) });
    await engine.syncNow();

    expect(gateway.get('boards', row.id)?.deleted_at).not.toBeNull();
  });

  it('jaringan putus: status offline, data lokal utuh, sync berikutnya berhasil', async () => {
    const row = board('Tetap aman');
    await writeLocal(db, 'boards', row);
    gateway.setOnline(false);

    const report = await engine.syncNow();

    expect(report.offline).toBe(true);
    expect(engine.getStatus().state).toBe('offline');
    expect(await db.outbox.count()).toBe(1);
    expect((await db.rows('boards').get(row.id))?.title).toBe('Tetap aman');

    gateway.setOnline(true);
    await engine.syncNow();
    expect(gateway.get('boards', row.id)).toBeDefined();
    expect(engine.getStatus().state).toBe('idle');
  });

  describe('kapan terakhir tersinkron', () => {
    it('diingat setelah aplikasi dibuka ulang, juga saat offline', async () => {
      await engine.syncNow();
      const last = engine.getStatus().lastSyncedAt;
      expect(last).not.toBeNull();

      gateway.setOnline(false);
      const reopened = new SyncEngine({ db, gateway, now });
      await reopened.syncNow();
      expect(reopened.getStatus()).toMatchObject({ state: 'offline', lastSyncedAt: last });
    });

    it('sebelum unduhan sesi ini selesai, datanya belum dianggap terbaru', async () => {
      await engine.syncNow();
      expect(engine.getStatus().fresh).toBe(true);

      gateway.setOnline(false);
      const reopened = new SyncEngine({ db, gateway, now });
      await reopened.syncNow();
      expect(reopened.getStatus().fresh).toBe(false);
      gateway.setOnline(true);
      await reopened.syncNow();
      expect(reopened.getStatus().fresh).toBe(true);
    });

    it('ikut hilang bersama data akunnya', async () => {
      await engine.syncNow();
      await db.delete();
      await db.open();
      await engine.refreshCounts();
      expect(engine.getStatus()).toMatchObject({ lastSyncedAt: null, fresh: false });
    });

    it('mengirim saja tidak mengubahnya', async () => {
      await engine.syncNow();
      const last = engine.getStatus().lastSyncedAt;
      await writeLocal(db, 'boards', board('Baru'));
      await engine.pushNow();
      expect(gateway.pushCalls).toBe(1);
      expect(engine.getStatus().lastSyncedAt).toBe(last);
    });
  });

  it('pemicu sync bersamaan tidak berjalan paralel: baris terkirim sekali, sisanya digabung', async () => {
    await writeLocal(db, 'boards', board('Sekali'));
    const [, b, c] = await Promise.all([engine.syncNow(), engine.syncNow(), engine.syncNow()]);
    // Pemicu kedua & ketiga digabung menjadi satu putaran tambahan setelah yang pertama selesai.
    expect(b).toBe(c);
    expect(gateway.pushCalls).toBe(1);
  });

  describe('unduhan pertama di perangkat baru', () => {
    it('beberapa tabel diunduh bersamaan, tetapi tidak semuanya sekaligus', async () => {
      const original = gateway.pullSince.bind(gateway);
      let open = 0;
      let most = 0;
      gateway.pullSince = async (...args) => {
        open += 1;
        most = Math.max(most, open);
        await new Promise((resolve) => setTimeout(resolve, 1));
        open -= 1;
        return original(...args);
      };
      await engine.syncNow();
      expect(most).toBeGreaterThan(1);
      expect(most).toBeLessThanOrEqual(6);
    });

    it('satu batch ditulis sekaligus, bukan satu per satu', async () => {
      for (let i = 0; i < 40; i += 1)
        gateway.serverWrite('boards', { ...board(`Papan ${String(i)}`) });
      const transaction = vi.spyOn(db, 'transaction');
      const report = await engine.syncNow();
      expect(report.pulled).toBe(40);
      expect(await db.rows('boards').count()).toBe(40);
      expect(transaction.mock.calls.length).toBeLessThan(10);
    });

    it('baris yang tidak berubah tidak ditulis ulang pada putaran berikutnya', async () => {
      gateway.serverWrite('boards', { ...board('Sama saja') });
      expect((await engine.syncNow()).pulled).toBe(1);
      // Jendela tumpang-tindih mengirim baris yang sama sekali lagi.
      expect((await engine.syncNow()).pulled).toBe(0);
    });

    it('penanda "data sudah lengkap" baru ada setelah semua tabel selesai diunduh', async () => {
      expect(await hasPulledOnce(db)).toBe(false);
      const original = gateway.pullSince.bind(gateway);
      gateway.pullSince = (table, ...rest) =>
        table === 'finance_expenses'
          ? Promise.reject(new GatewayNetworkError())
          : original(table, ...rest);
      expect((await engine.syncNow()).offline).toBe(true);
      expect(await hasPulledOnce(db)).toBe(false);

      gateway.pullSince = original;
      await engine.syncNow();
      expect(await hasPulledOnce(db)).toBe(true);
    });

    it('unduhan yang gagal di satu tabel menunggu tabel lain berhenti dulu', async () => {
      const original = gateway.pullSince.bind(gateway);
      let open = 0;
      gateway.pullSince = async (table, ...rest) => {
        open += 1;
        await new Promise((resolve) => setTimeout(resolve, table === 'profiles' ? 0 : 5));
        open -= 1;
        if (table === 'profiles') throw new GatewayNetworkError();
        return original(table, ...rest);
      };
      await engine.syncNow();
      expect(open).toBe(0);
    });

    it('perangkat yang datanya sudah ada sebelum penanda ini dianggap lengkap', async () => {
      const name = `lb-lama-${String(++dbCount)}`;
      const old = new Dexie(name);
      old.version(10).stores({ profiles: 'id, updated_at, user_id', kv: 'key' });
      await old.open();
      await old.table('profiles').put({ id: A, updated_at: iso(now()) });
      old.close();
      const upgraded = new LazyBreakerDb(name);
      await upgraded.open();
      expect(await hasPulledOnce(upgraded)).toBe(true);
      await upgraded.delete();
    });
  });

  describe('pushNow: mengirim perubahan tanpa mengunduh', () => {
    it('mengirim antrean dan tidak menarik satu tabel pun', async () => {
      const row = board('Segera terkirim');
      await writeLocal(db, 'boards', row);
      const pull = vi.spyOn(gateway, 'pullSince');
      await engine.pushNow();
      expect(gateway.get('boards', row.id)).toBeDefined();
      expect(await db.outbox.count()).toBe(0);
      expect(engine.getStatus()).toMatchObject({ state: 'idle', pending: 0 });
      expect(pull).not.toHaveBeenCalled();
    });

    it('tanpa antrean tidak melakukan apa-apa', async () => {
      const states: string[] = [];
      engine.subscribe((s) => states.push(s.state));
      await engine.pushNow();
      expect(states).toEqual([]);
      expect(gateway.pushCalls).toBe(0);
    });

    it('saat sync berjalan, perubahannya ikut di putaran sesudahnya', async () => {
      const row = board('Di tengah sync');
      const original = gateway.pullSince.bind(gateway);
      let pushed: Promise<unknown> | undefined;
      gateway.pullSince = async (...args) => {
        if (!pushed) {
          gateway.pullSince = original;
          await writeLocal(db, 'boards', row);
          pushed = engine.pushNow();
        }
        return original(...args);
      };
      await engine.syncNow();
      await pushed;
      expect(gateway.get('boards', row.id)).toBeDefined();
    });

    it('luring: antrean utuh dan statusnya offline', async () => {
      await writeLocal(db, 'boards', board('Nanti saja'));
      gateway.setOnline(false);
      await engine.pushNow();
      expect(engine.getStatus()).toMatchObject({ state: 'offline', pending: 1 });
    });
  });

  describe('justSent: mengenali gema dari kiriman sendiri', () => {
    it('benar sebentar setelah barisnya terkirim, untuk baris itu saja', async () => {
      const row = board('Kiriman sendiri');
      await writeLocal(db, 'boards', row);
      expect(engine.justSent('boards', row.id)).toBe(false);
      await engine.pushNow();
      expect(engine.justSent('boards', row.id)).toBe(true);
      expect(engine.justSent('cards', row.id)).toBe(false);
      expect(engine.justSent('boards', newId(now()))).toBe(false);
      clock += 60_000;
      expect(engine.justSent('boards', row.id)).toBe(false);
    });

    it('baris yang gagal terkirim tidak dianggap terkirim', async () => {
      const row = board('Gagal');
      await writeLocal(db, 'boards', row);
      gateway.failTransientOnce();
      await engine.pushNow();
      expect(engine.justSent('boards', row.id)).toBe(false);
    });
  });

  it('pushNow tidak mengulang yang baru saja gagal; itu tugas sync berkala', async () => {
    const row = board('Gagal sekali');
    await writeLocal(db, 'boards', row);
    gateway.failTransientOnce();
    await engine.pushNow();
    const calls = gateway.pushCalls;
    await engine.pushNow();
    expect(gateway.pushCalls).toBe(calls);
    await engine.syncNow();
    expect(gateway.get('boards', row.id)).toBeDefined();
  });

  it('onLocalChange tetap mendengar setelah database dihapus lalu dibuka lagi (ganti akun)', async () => {
    const heard = vi.fn();
    onLocalChange(db, heard);
    await db.delete();
    await db.open();
    await writeLocal(db, 'boards', board('Akun baru'));
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it('onLocalChange tidak berbunyi saat engine mencatat percobaan yang gagal', async () => {
    await writeLocal(db, 'boards', board('Gagal'));
    const heard = vi.fn();
    onLocalChange(db, heard);
    gateway.failTransientOnce();
    await engine.syncNow();
    expect(heard).not.toHaveBeenCalled();
  });

  it('onLocalChange memberi tahu tiap ada perubahan yang perlu dikirim', async () => {
    const heard = vi.fn();
    const stop = onLocalChange(db, heard);
    const row = board('Berubah');
    await writeLocal(db, 'boards', row);
    await writeLocal(db, 'boards', { ...row, title: 'Berubah lagi' });
    expect(heard).toHaveBeenCalledTimes(2);
    stop();
    await writeLocal(db, 'boards', { ...row, title: 'Sesudah berhenti' });
    expect(heard).toHaveBeenCalledTimes(2);
  });
});
