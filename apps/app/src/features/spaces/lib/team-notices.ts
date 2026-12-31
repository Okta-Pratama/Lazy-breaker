import {
  notificationIdFor,
  notificationsFor,
  noticesSince,
  type Notice,
  type SpaceNotification,
} from '@lazy-breaker/core';
import { useLiveRows, type LazyBreakerDb, type MemberProfile } from '@lazy-breaker/db';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';

/** Kabar tim untuk notifikasi HP dan halaman Pemberitahuan: siapa berbuat apa, lalu di mana. */
export async function teamNotice(
  db: LazyBreakerDb,
  item: SpaceNotification,
  t: TFunction,
): Promise<Notice> {
  const [space, actor] = await Promise.all([
    db.rows('spaces').get(item.spaceId),
    actorName(db, item.spaceId, item.actorId),
  ]);
  return {
    id: String(notificationIdFor(item.id)),
    key: item.id,
    kind: 'team',
    title: t(`spaces.notify.${item.kind}`, { actor: actor ?? t('spaces.detail.unknownMember') }),
    body: [item.title, space?.name].filter(Boolean).join(', '),
    at: new Date(item.createdAt).toISOString(),
    href: item.boardId
      ? `/focus/boards/${item.boardId}${item.cardId ? `?card=${item.cardId}` : ''}`
      : `/spaces/${item.spaceId}`,
  };
}

/** Kabar tim yang menyangkut saya. Riwayatnya sudah tersinkron, jadi tidak perlu dicatat lagi. */
export function useTeamNotices(now: Date): Notice[] | undefined {
  const { t } = useTranslation();
  const { db, session } = useData();
  const me = session?.userId;
  // Per hari, supaya tidak membaca ulang setiap menit.
  const since = noticesSince(now).slice(0, 10);
  return useLiveRows(async () => {
    if (!me) return [];
    const rows = await db.rows('space_activity').where('updated_at').above(since).toArray();
    return Promise.all(notificationsFor(rows, me).map((item) => teamNotice(db, item, t)));
  }, [db, me, since, t]);
}

async function actorName(
  db: LazyBreakerDb,
  spaceId: string,
  actorId: string | null,
): Promise<string | null> {
  if (!actorId) return null;
  const cached = (await db.kv.get(`spaces.profiles.${spaceId}`))?.value;
  if (!Array.isArray(cached)) return null;
  const found = (cached as MemberProfile[]).find((p) => p.userId === actorId);
  return found?.displayName || null;
}
