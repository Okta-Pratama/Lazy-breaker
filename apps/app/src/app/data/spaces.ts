import type { LazyBreakerDb } from '@lazy-breaker/db';

/**
 * Ruang Pribadi pengguna di database lokal (dibuat server saat pendaftaran, ikut tertarik sync).
 * `null` bila belum tertarik: perangkat yang baru diperbarui ke Fase 4 sebelum sync pertamanya.
 */
export async function personalSpaceId(db: LazyBreakerDb, userId: string): Promise<string | null> {
  const spaces = await db.rows('spaces').where('user_id').equals(userId).toArray();
  return spaces.find((s) => s.kind === 'personal' && s.deleted_at === null)?.id ?? null;
}
