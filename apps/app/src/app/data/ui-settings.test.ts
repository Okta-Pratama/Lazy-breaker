import { newId } from '@lazy-breaker/core';
import { createRepository, LazyBreakerDb } from '@lazy-breaker/db';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { seedProfile, TEST_USER } from '@/test/render-app';
import { updateUiSettings } from './ui-settings';

let db: LazyBreakerDb;

beforeEach(async () => {
  db = new LazyBreakerDb(`lb-ui-settings-${newId(Date.now())}`);
  await db.open();
  await seedProfile(db, TEST_USER, true);
});

afterEach(async () => {
  await db.delete();
});

const repo = () =>
  createRepository(db, 'user_settings', { now: Date.now, newId, userId: () => TEST_USER });

describe('updateUiSettings', () => {
  it('perubahan beruntun tidak saling menimpa', async () => {
    const settings = repo();
    // Dipanggil tanpa menunggu, seperti klik cepat di panel pengaturan.
    const writes = [
      updateUiSettings(db, settings, TEST_USER, (ui) => ({
        reader: { ...ui.reader, theme: 'sepia' },
      })),
      updateUiSettings(db, settings, TEST_USER, (ui) => ({
        reader: { ...ui.reader, fontSize: ui.reader.fontSize + 10 },
      })),
      updateUiSettings(db, settings, TEST_USER, (ui) => ({
        reader: { ...ui.reader, fontSize: ui.reader.fontSize + 10 },
      })),
      updateUiSettings(db, settings, TEST_USER, () => ({ highlightLabels: { yellow: 'Penting' } })),
    ];
    await Promise.all(writes);

    const row = await db.rows('user_settings').get(TEST_USER);
    expect(row?.ui).toMatchObject({
      reader: { theme: 'sepia', fontSize: 120 },
      highlightLabels: { yellow: 'Penting' },
    });
  });

  it('mempertahankan field ui lain yang tidak diubah', async () => {
    await db.rows('user_settings').update(TEST_USER, { ui: { todayCards: ['books'] } });
    await updateUiSettings(db, repo(), TEST_USER, () => ({ highlightLabels: { red: 'Kritik' } }));
    const row = await db.rows('user_settings').get(TEST_USER);
    expect(row?.ui).toEqual({ todayCards: ['books'], highlightLabels: { red: 'Kritik' } });
  });

  it('satu tulisan gagal tidak menghentikan antrean', async () => {
    const settings = repo();
    const failed = updateUiSettings(db, settings, TEST_USER, () => {
      throw new Error('rusak');
    });
    const next = updateUiSettings(db, settings, TEST_USER, (ui) => ({
      reader: { ...ui.reader, theme: 'dark' },
    }));
    await expect(failed).rejects.toThrow('rusak');
    await next;
    const row = await db.rows('user_settings').get(TEST_USER);
    expect(row?.ui).toMatchObject({ reader: { theme: 'dark' } });
  });
});
