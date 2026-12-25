import { elapsedSeconds, type MemberLiveStatus } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { formatMinutes } from '@/shared/format-minutes';

/** Sesi yang masih berjalan dihitung sampai "sekarang"; cukup diperbarui tiap menit. */
export function useMinute(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/**
 * Kalimat status anggota: "Mengerjakan Rancang logo, 25 mnt", "Online". Selama Realtime belum
 * tersambung, orang lain belum bisa disebut offline.
 */
export function useStatusText(
  spaceId: string,
  now: Date,
  connected: boolean,
): (status: MemberLiveStatus | undefined) => string {
  const { t } = useTranslation();
  const { db } = useData();
  const cards = useLiveRows(
    () => db.rows('cards').where('space_id').equals(spaceId).toArray(),
    [db, spaceId],
  );
  return (s) => {
    if (!s || s.status === 'offline') {
      return t(connected ? 'spaces.tracking.status.offline' : 'spaces.tracking.status.waiting');
    }
    if (s.status !== 'working') return t(`spaces.tracking.status.${s.status}`);
    const card = cards?.find((c) => c.id === s.cardId)?.title;
    const doing = card ? t('spaces.team.workingOn', { card }) : t('spaces.tracking.status.working');
    if (!s.startedAt) return doing;
    const seconds = elapsedSeconds({ started_at: s.startedAt, ended_at: null }, now);
    return `${doing}, ${formatMinutes(seconds / 60, t)}`;
  };
}
