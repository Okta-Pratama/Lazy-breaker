import { syncTableNames } from '@lazy-breaker/core';
import type { LazyBreakerDb } from '@lazy-breaker/db';

export interface AccountExport {
  app: 'Lazybreaker';
  exportedAt: string;
  email: string | null;
  data: Record<string, unknown[]>;
  /** Isi papan tulis per id papan. */
  whiteboardScenes: Record<string, unknown>;
}

/**
 * Seluruh data milik pengguna sebagai satu objek JSON. Baris buatan anggota lain di ruang tim
 * tidak ikut: itu data mereka. `missing` = judul papan yang isinya tidak bisa dimuat (offline).
 */
export async function buildAccountExport(
  db: LazyBreakerDb,
  owner: { userId: string; email: string | null },
  loadScene: (id: string) => Promise<unknown>,
  now: Date,
): Promise<{ content: AccountExport; missing: string[] }> {
  const data: Record<string, unknown[]> = {};
  for (const table of syncTableNames) {
    const column = table === 'profiles' ? 'id' : 'user_id';
    data[table] = await db
      .table<Record<string, unknown>>(table)
      .filter((row) => row[column] === owner.userId && (row.deleted_at ?? null) === null)
      .toArray();
  }
  const whiteboardScenes: Record<string, unknown> = {};
  const missing: string[] = [];
  for (const row of data.whiteboards as { id: string; title: string }[]) {
    try {
      whiteboardScenes[row.id] = await loadScene(row.id);
    } catch {
      missing.push(row.title);
    }
  }
  return {
    content: {
      app: 'Lazybreaker',
      exportedAt: now.toISOString(),
      email: owner.email,
      data,
      whiteboardScenes,
    },
    missing,
  };
}
