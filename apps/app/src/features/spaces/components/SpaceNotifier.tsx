import { notificationIdFor, notificationsFor } from '@lazy-breaker/core';
import type { MemberProfile } from '@lazy-breaker/db';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useSyncStatus } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';

/** Batas riwayat yang sudah diperiksa (kv): hanya kejadian sesudahnya yang dinotifikasi. */
export const NOTIFIED_KEY = 'spaces.notifiedAt';

/**
 * Notifikasi lokal untuk kejadian ruang tim (11-fitur-tim §4): ditugaskan ke saya, disebut, atau
 * kartu yang ditugaskan ke saya selesai. Diperiksa setiap sync selesai. Riwayat yang ikut tertarik
 * saat baru bergabung lebih tua dari batas, jadi tidak membanjiri notifikasi.
 * Tanpa izin notifikasi tidak ada yang tampil (izin diminta di Pengaturan, didahului penjelasan).
 */
export function SpaceNotifier() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { db, session } = useData();
  const platform = usePlatform();
  const status = useSyncStatus();
  const running = useRef(false);
  const me = session?.userId;

  useEffect(() => {
    if (!me || status.state !== 'idle' || running.current) return;
    running.current = true;
    void (async () => {
      try {
        const mark = (await db.kv.get(NOTIFIED_KEY))?.value;
        const latest = await db.rows('space_activity').orderBy('updated_at').last();
        if (typeof mark !== 'string') {
          // Pertama kali: catat batas tanpa menotifikasi riwayat lama.
          await db.kv.put({ key: NOTIFIED_KEY, value: latest?.updated_at ?? '' });
          return;
        }
        if (!latest || latest.updated_at <= mark) return;
        const rows = await db.rows('space_activity').where('updated_at').above(mark).toArray();
        await db.kv.put({ key: NOTIFIED_KEY, value: latest.updated_at });
        const items = notificationsFor(rows, me);
        if (items.length === 0) return;
        if ((await platform.notifications.checkPermission()) !== 'granted') return;
        for (const item of items) {
          const [space, actor] = await Promise.all([
            db.rows('spaces').get(item.spaceId),
            actorName(db, item.spaceId, item.actorId),
          ]);
          await platform.notifications.showNow({
            id: notificationIdFor(item.id),
            channel: 'ruang',
            title: space?.name ?? t('spaces.notify.channelName'),
            body: t(`spaces.notify.${item.kind}`, {
              actor: actor ?? t('spaces.detail.unknownMember'),
              title: item.title,
            }),
            data: {
              kind: 'space',
              spaceId: item.spaceId,
              boardId: item.boardId ?? '',
              cardId: item.cardId ?? '',
            },
          });
        }
      } catch (error) {
        console.error('Notifikasi ruang tim gagal', error);
      } finally {
        running.current = false;
      }
    })();
  }, [db, me, platform, status, t]);

  useEffect(
    () =>
      platform.notifications.onAction((event) => {
        if (event.data.kind !== 'space') return;
        const { boardId, spaceId } = event.data;
        void navigate(boardId ? `/focus/boards/${boardId}` : `/spaces/${spaceId ?? ''}`);
      }),
    [navigate, platform],
  );

  return null;
}

async function actorName(
  db: ReturnType<typeof useData>['db'],
  spaceId: string,
  actorId: string | null,
): Promise<string | null> {
  if (!actorId) return null;
  const cached = (await db.kv.get(`spaces.profiles.${spaceId}`))?.value;
  if (!Array.isArray(cached)) return null;
  const found = (cached as MemberProfile[]).find((p) => p.userId === actorId);
  return found?.displayName || null;
}
