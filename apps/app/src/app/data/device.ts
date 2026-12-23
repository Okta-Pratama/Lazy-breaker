import { deterministicId, newId, type RowOf } from '@lazy-breaker/core';
import { enqueue, type LazyBreakerDb } from '@lazy-breaker/db';
import type { Platform, PlatformKind } from '@lazy-breaker/platform';

/** Id instalasi aplikasi; tetap sama walau data lokal dihapus saat keluar. */
const INSTALL_ID_KEY = 'install-id';

/** `devices.platform` di database memakai 'windows', bukan 'desktop'. */
export function devicePlatform(kind: PlatformKind): RowOf<'devices'>['platform'] {
  return kind === 'desktop' ? 'windows' : kind;
}

/**
 * Id baris `devices` = UUID v5 dari (instalasi, pengguna). Disimpan di SecureStorage (bukan Dexie)
 * agar login ulang tidak membuat baris baru; dan berbeda per akun, karena RLS + FK komposit
 * (device_id, user_id) menolak baris perangkat milik akun lain di perangkat bersama.
 */
export async function currentDeviceId(
  platform: Platform,
  userId: string,
  nowMs: number,
): Promise<string> {
  let install = await platform.secureStorage.get(INSTALL_ID_KEY);
  if (!install) {
    install = newId(nowMs);
    await platform.secureStorage.set(INSTALL_ID_KEY, install);
  }
  return deterministicId(['device', install, userId]);
}

/** Daftarkan / perbarui baris `devices` untuk perangkat ini (01-arsitektur §5). */
export async function registerDevice(
  db: LazyBreakerDb,
  platform: Platform,
  userId: string,
  nowMs: number,
): Promise<void> {
  const id = await currentDeviceId(platform, userId, nowMs);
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

export function appVersion(): string {
  const v: unknown = import.meta.env.VITE_APP_VERSION;
  return typeof v === 'string' && v !== '' ? v : '0.1.0';
}

// Nama bawaan tersimpan sebagai data (bisa diganti pengguna kelak), jadi tetap berbahasa
// Indonesia di database; yang diterjemahkan hanya tampilannya (deviceLabel).
const DEFAULT_DEVICE_NAMES = {
  web: 'Browser',
  android: 'HP Android',
  desktop: 'PC Windows',
} as const;

function deviceName(kind: PlatformKind): string {
  return DEFAULT_DEVICE_NAMES[kind];
}

/** Nama perangkat untuk ditampilkan: nama bawaan mengikuti bahasa aplikasi, nama lain apa adanya. */
export function deviceLabel(
  name: string,
  t: (key: `device.default.${PlatformKind}`) => string,
): string {
  for (const [kind, value] of Object.entries(DEFAULT_DEVICE_NAMES) as [PlatformKind, string][]) {
    if (name === value) return t(`device.default.${kind}`);
  }
  return name;
}
