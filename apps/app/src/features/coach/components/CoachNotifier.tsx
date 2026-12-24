import { notificationIdFor } from '@lazy-breaker/core';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useSyncStatus } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';

/** Laporan sampai waktu ini sudah diperiksa (kv), jadi satu laporan hanya diberitahukan sekali. */
export const COACH_NOTIFIED_KEY = 'coach.notifiedAt';

/** Beri tahu saat laporan mingguan baru masuk lewat sync. Tanpa izin notifikasi: diam. */
export function CoachNotifier() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { db } = useData();
  const { notifications } = usePlatform();
  const status = useSyncStatus();
  const running = useRef(false);
  const reading = pathname === '/coach';

  useEffect(() => {
    if (status.state !== 'idle' || running.current) return;
    running.current = true;
    void (async () => {
      try {
        const mark = (await db.kv.get(COACH_NOTIFIED_KEY))?.value;
        const reports = await db.rows('coach_reports').toArray();
        const latest = reports
          .filter((r) => r.deleted_at === null)
          .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
        const seen = typeof mark === 'string' ? mark : null;
        if (seen !== null && (!latest || latest.created_at <= seen)) return;
        await db.kv.put({ key: COACH_NOTIFIED_KEY, value: latest?.created_at ?? '' });
        // Pertama kali: laporan lama tidak diberitahukan. Halaman Coach terbuka: sudah terlihat.
        if (seen === null || !latest || latest.status !== 'new' || reading) return;
        if ((await notifications.checkPermission()) !== 'granted') return;
        await notifications.showNow({
          id: notificationIdFor(latest.id),
          channel: 'coach',
          title: t('coach.notify.title'),
          body: t('coach.notify.body'),
          data: { kind: 'coach' },
        });
      } catch (error) {
        console.error('Notifikasi Coach gagal', error);
      } finally {
        running.current = false;
      }
    })();
  }, [db, notifications, reading, status, t]);

  useEffect(
    () =>
      notifications.onAction((event) => {
        if (event.data.kind === 'coach') void navigate('/coach');
      }),
    [navigate, notifications],
  );

  return null;
}
