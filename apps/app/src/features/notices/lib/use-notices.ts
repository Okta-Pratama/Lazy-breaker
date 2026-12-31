import {
  countUnread,
  dueNotices,
  notificationIdFor,
  noticesSince,
  type Notice,
  type NoticeRead,
} from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useProfile } from '@/app/data/hooks';
import { useNoticeLog } from '@/app/data/notices';
import { useNow } from '@/features/schedule';
import { useTeamNotices } from '@/features/spaces';

const MINUTE = 60_000;
/** Selama pengingat pertama belum dicatat, belum ada yang menunggu dibaca. */
const ALL_READ: NoticeRead = { before: '9999-12-31T00:00:00.000Z', ids: [] };

/** Pengingat, kabar tim, dan saran mingguan yang sudah waktunya, terbaru di atas. */
export function useNotices():
  { list: Notice[]; read: NoticeRead; now: Date; timeZone: string } | undefined {
  const now = useNow(MINUTE);
  const timeZone = useProfile()?.timezone;
  const stored = useNoticeLog();
  const team = useTeamNotices(now);
  const advice = useAdvice(now);
  return useMemo(
    () =>
      timeZone && stored && team && advice
        ? {
            list: dueNotices([...stored.log, ...team, ...advice], now, timeZone),
            read: stored.read ?? ALL_READ,
            now,
            timeZone,
          }
        : undefined,
    [timeZone, stored, team, advice, now],
  );
}

/** Untuk angka di lonceng. */
export function useUnreadCount(): number {
  const notices = useNotices();
  return notices ? countUnread(notices.list, notices.read, 'all') : 0;
}

function useAdvice(now: Date): Notice[] | undefined {
  const { t } = useTranslation();
  const { db } = useData();
  const since = noticesSince(now).slice(0, 10);
  return useLiveRows(async () => {
    const reports = await db.rows('coach_reports').toArray();
    return reports
      .filter((r) => r.deleted_at === null && r.created_at > since)
      .map((r): Notice => ({
        id: String(notificationIdFor(r.id)),
        key: r.id,
        kind: 'advice',
        title: t('coach.notify.title'),
        body: t('coach.notify.body'),
        at: new Date(r.created_at).toISOString(),
        href: '/coach',
      }));
  }, [db, since, t]);
}
