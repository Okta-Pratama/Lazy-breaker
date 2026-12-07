import { secondsByCard } from '@lazy-breaker/core';
import { useMemo } from 'react';
import { useNow } from './use-now';
import { useMySessions } from './use-stats';

const EMPTY = new Map<string, number>();

/** Total waktu kerja per kartu (sesi berjalan ikut dihitung, diperbarui tiap menit). */
export function useCardSeconds(): Map<string, number> {
  const sessions = useMySessions();
  const now = useNow();
  return useMemo(() => (sessions ? secondsByCard(sessions, now) : EMPTY), [sessions, now]);
}
