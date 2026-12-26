import type { RowOf } from '@lazy-breaker/core';
import type { Repository } from '@lazy-breaker/db';
import type { InstalledApp } from '@lazy-breaker/platform';
import { withCurrent } from '@/shared/with-current';

type GuardCategory = RowOf<'guard_apps'>['category'];
const CATEGORIES = new Set<GuardCategory>(['game', 'social', 'video', 'chat', 'browser', 'other']);

/** Kategori dari Android dipetakan ke kategori tabel; yang tidak dikenal menjadi `other`. */
export function toCategory(category: string): GuardCategory {
  return CATEGORIES.has(category as GuardCategory) ? (category as GuardCategory) : 'other';
}

/** Saran awal (04 §6): game, media sosial, dan video dicentang; sisanya tidak. */
export function suggested(app: Pick<InstalledApp, 'category'>): boolean {
  return ['game', 'social', 'video'].includes(app.category);
}

/**
 * Daftar aplikasi untuk dipilih: aplikasi yang dilindungi (telepon, SMS, peta, Lazy Breaker,
 * izin pengguna) tidak pernah tampil, supaya tidak bisa dibatasi (04 §1).
 */
export function selectableApps(
  installed: readonly InstalledApp[],
  protectedIds: readonly string[],
  alwaysAllowed: readonly string[],
): InstalledApp[] {
  const blocked = new Set([...protectedIds, ...alwaysAllowed]);
  return installed
    .filter((app) => !blocked.has(app.id))
    .sort((a, b) => Number(suggested(b)) - Number(suggested(a)) || a.label.localeCompare(b.label));
}

/**
 * Batas satu aplikasi per hari yang bisa dipilih: `null` = ikut Waktu Santai saja, 0 = selalu
 * terkunci.
 */
export const capChoices = (current: number | null): (number | null)[] => [
  null,
  ...withCurrent([15, 30, 45, 60, 90, 120], current || 30),
  0,
];

/**
 * Simpan pilihan untuk perangkat ini: dipilih → is_limited true; tidak dipilih tapi pernah
 * tersimpan → is_limited false (batas harian tetap diingat). Hanya baris yang berubah ditulis.
 */
export async function saveSelection(
  repo: Repository<'guard_apps'>,
  deviceId: string,
  installed: readonly InstalledApp[],
  existing: readonly RowOf<'guard_apps'>[],
  selected: ReadonlySet<string>,
): Promise<number> {
  const mine = new Map(
    existing
      .filter((r) => r.device_id === deviceId && r.deleted_at === null)
      .map((r) => [r.app_id, r]),
  );
  let writes = 0;
  for (const app of installed) {
    const want = selected.has(app.id);
    const row = mine.get(app.id);
    if (row) {
      if (row.is_limited !== want) {
        await repo.update(row.id, { is_limited: want });
        writes += 1;
      }
    } else if (want) {
      await repo.create({
        device_id: deviceId,
        app_id: app.id,
        display_name: app.label,
        category: toCategory(app.category),
        is_limited: true,
        daily_cap_minutes: null,
      });
      writes += 1;
    }
  }
  return writes;
}
