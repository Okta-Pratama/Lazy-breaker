import type { RowOf } from '@lazy-breaker/core';

type Session = RowOf<'activity_sessions'>;

/** Jenis yang terakhir kucatat sendiri; membaca buku mencatat jenisnya otomatis. */
export function lastType(
  sessions: readonly Session[],
  types: readonly RowOf<'activity_types'>[],
): string {
  const latest = sessions
    .filter((s) => s.source !== 'reader' && types.some((x) => x.id === s.activity_type_id))
    .reduce<Session | null>((a, b) => (a && a.started_at > b.started_at ? a : b), null);
  return latest?.activity_type_id ?? types.find((x) => x.is_productive)?.id ?? types[0]?.id ?? '';
}
