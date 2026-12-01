import { newId, type RowOf } from '@lazy-breaker/core';
import { enqueue, type LazyBreakerDb } from '@lazy-breaker/db';
import type { Platform, PlatformKind } from '@lazy-breaker/platform';

const DEVICE_ID_KEY = 'device-id';

/** `devices.platform` di database memakai 'windows', bukan 'desktop'. */
export function devicePlatform(kind: PlatformKind): RowOf<'devices'>['platform'] {
  return kind === 'desktop' ? 'windows' : kind;
}

/**
 * Id perangkat disimpan di SecureStorage (bukan Dexie), sehingga tetap sama walau
 * data lokal dihapus saat keluar; login ulang tidak membuat baris perangkat baru.
 */
async function deviceId(platform: Platform, nowMs: number): Promise<string> {
  const saved = await platform.secureStorage.get(DEVICE_ID_KEY);
  if (saved) return saved;
  const id = newId(nowMs);
  await platform.secureStorage.set(DEVICE_ID_KEY, id);
  return id;
}

/** Daftarkan / perbarui baris `devices` untuk perangkat ini (01-arsitektur §5). */
export async function registerDevice(
  db: LazyBreakerDb,
  platform: Platform,
  userId: string,
  nowMs: number,
): Promise<void> {
  const id = await deviceId(platform, nowMs);
  const stamp = new Date(nowMs).toISOString();
  const store = db.rows('devices');
  await db.transaction('rw', [store, db.outbox], async () => {
    const existing = await store.get(id);
    await store.put({
      id,
      user_id: userId,
      platform: devicePlatform(platform.kind),
      name: existing?.name ?? deviceName(platform.kind),
      app_version: appVersion(),
      os_version: typeof navigator === 'undefined' ? null : navigator.platform || null,
      capabilities: { ...platform.capabilities },
      last_seen_at: stamp,
      created_at: existing?.created_at ?? stamp,
      updated_at: stamp,
      deleted_at: null,
    });
    await enqueue(db, 'devices', id, nowMs);
  });
}

function appVersion(): string {
  const v: unknown = import.meta.env.VITE_APP_VERSION;
  return typeof v === 'string' && v !== '' ? v : '0.1.0';
}

function deviceName(kind: PlatformKind): string {
  return { web: 'Browser', android: 'HP Android', desktop: 'PC Windows' }[kind];
}
