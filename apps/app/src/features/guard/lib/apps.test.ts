import { newId, type RowOf } from '@lazy-breaker/core';
import { createRepository, LazyBreakerDb } from '@lazy-breaker/db';
import type { InstalledApp } from '@lazy-breaker/platform';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { capChoices, saveSelection, selectableApps, toCategory } from './apps';

const USER = '00000000-0000-4000-8000-000000000001';
const DEVICE = '00000000-0000-4000-8000-0000000000d1';
const apps: InstalledApp[] = [
  { id: 'com.whatsapp', label: 'WhatsApp', category: 'chat' },
  { id: 'com.mobile.legends', label: 'Mobile Legends', category: 'game' },
  { id: 'com.android.dialer', label: 'Telepon', category: 'other' },
  { id: 'com.instagram.android', label: 'Instagram', category: 'social' },
  { id: 'com.bank', label: 'Bank', category: 'other' },
];

describe('selectableApps', () => {
  it('menyembunyikan aplikasi dilindungi & yang selalu diizinkan, saran di atas', () => {
    const list = selectableApps(apps, ['com.android.dialer'], ['com.bank']);
    expect(list.map((a) => a.id)).toEqual([
      'com.instagram.android',
      'com.mobile.legends',
      'com.whatsapp',
    ]);
  });

  it('kategori tak dikenal menjadi other', () => {
    expect(toCategory('productivity')).toBe('other');
    expect(toCategory('game')).toBe('game');
  });
});

describe('capChoices', () => {
  it('ikut Waktu Santai lebih dulu, selalu terkunci paling akhir', () => {
    expect(capChoices(null)).toEqual([null, 15, 30, 45, 60, 90, 120, 0]);
    expect(capChoices(30)).toEqual(capChoices(null));
  });

  it('batas lama yang diketik sendiri tetap ada di urutannya', () => {
    expect(capChoices(25)).toEqual([null, 15, 25, 30, 45, 60, 90, 120, 0]);
  });
});

describe('saveSelection', () => {
  let db: LazyBreakerDb;
  beforeEach(() => {
    db = new LazyBreakerDb(`apps-${newId(Date.now())}`);
  });
  afterEach(async () => {
    db.close();
    await db.delete();
  });

  it('membuat yang dipilih, mematikan yang dilepas, tanpa menulis ulang yang sama', async () => {
    const repo = createRepository(db, 'guard_apps', { now: Date.now, newId, userId: () => USER });
    const rows = () => db.rows('guard_apps').toArray() as Promise<RowOf<'guard_apps'>[]>;
    expect(
      await saveSelection(
        repo,
        DEVICE,
        apps,
        [],
        new Set(['com.mobile.legends', 'com.instagram.android']),
      ),
    ).toBe(2);
    expect(
      await saveSelection(
        repo,
        DEVICE,
        apps,
        await rows(),
        new Set(['com.mobile.legends', 'com.instagram.android']),
      ),
    ).toBe(0);
    expect(
      await saveSelection(repo, DEVICE, apps, await rows(), new Set(['com.mobile.legends'])),
    ).toBe(1);
    const byApp = new Map((await rows()).map((r) => [r.app_id, r]));
    expect(byApp.get('com.mobile.legends')).toMatchObject({ is_limited: true, category: 'game' });
    expect(byApp.get('com.instagram.android')?.is_limited).toBe(false);
    expect(byApp.has('com.whatsapp')).toBe(false);
  });
});
