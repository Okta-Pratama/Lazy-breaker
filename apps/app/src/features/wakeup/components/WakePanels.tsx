import { wakeStats, type RowOf, type WakeupSettings } from '@lazy-breaker/core';
import type { WakePermissions } from '@lazy-breaker/platform';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@lazy-breaker/ui';
import { HeartPulse, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatDuration } from '../lib/format';

const DAY = 24 * 60 * 60_000;

/** Izin wajib yang belum ada → alarm bisa telat/tidak tampil saat terkunci (08 §3). */
export function PermissionBanner({
  permissions,
  cameraNeeded,
}: {
  permissions: WakePermissions;
  cameraNeeded: boolean;
}) {
  const { t } = useTranslation();
  const required =
    permissions.exactAlarm && permissions.fullScreenIntent && permissions.notifications;
  if (required && (permissions.camera || !cameraNeeded)) return null;
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm"
    >
      <ShieldAlert aria-hidden="true" className="size-5 shrink-0 text-amber-600" />
      <p className="min-w-0 flex-1">
        {required ? t('wakeup.cameraMissing') : t('wakeup.permissionsMissing')}
      </p>
      <Button asChild size="sm" variant="outline">
        <Link to="/wakeup/setup">{t('wakeup.fixPermissions')}</Link>
      </Button>
    </div>
  );
}

/** Mode Sakit (08 §6): 24 jam tantangan kamera diganti matematika. */
export function SickModeCard({
  settings,
  now,
  timeZone,
  onChange,
}: {
  settings: WakeupSettings;
  now: Date;
  timeZone: string;
  onChange: (until: string | null) => void;
}) {
  const { t, i18n } = useTranslation();
  const until = settings.sickModeUntil ? new Date(settings.sickModeUntil) : null;
  const active = until !== null && until.getTime() > now.getTime();
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center gap-3 p-4">
        <HeartPulse aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="font-medium">{t('wakeup.sick.title')}</p>
          <p className="text-sm text-muted-foreground">
            {active
              ? t('wakeup.sick.until', {
                  time: new Intl.DateTimeFormat(i18n.language, {
                    weekday: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                    hourCycle: 'h23',
                    timeZone,
                  }).format(until),
                })
              : t('wakeup.sick.description')}
          </p>
        </div>
        <Button
          size="sm"
          variant={active ? 'outline' : 'secondary'}
          onClick={() => onChange(active ? null : new Date(now.getTime() + DAY).toISOString())}
        >
          {active ? t('wakeup.sick.turnOff') : t('wakeup.sick.turnOn')}
        </Button>
      </CardContent>
    </Card>
  );
}

/** Statistik 30 hari (08 §8): tepat waktu, rata-rata sampai bangun, tantangan terlama. */
export function WakeStatsCard({ logs, now }: { logs: RowOf<'wake_logs'>[]; now: Date }) {
  const { t } = useTranslation();
  const since = now.getTime() - 30 * DAY;
  const recent = logs.filter((l) => new Date(l.scheduled_for).getTime() >= since);
  const stats = wakeStats(recent);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t('wakeup.stats.title')}</CardTitle>
      </CardHeader>
      <CardContent>
        {stats.total === 0 ? (
          <p className="text-sm text-muted-foreground">{t('wakeup.stats.none')}</p>
        ) : (
          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-muted-foreground">{t('wakeup.stats.onTime')}</dt>
              <dd className="text-base font-semibold">
                {t('wakeup.stats.onTimeValue', { done: stats.onTime, total: stats.total })}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t('wakeup.stats.average')}</dt>
              <dd className="text-base font-semibold">
                {stats.averageSecondsToWake === null
                  ? '–'
                  : formatDuration(stats.averageSecondsToWake, t)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t('wakeup.stats.hardest')}</dt>
              <dd className="text-base font-semibold">
                {stats.hardestChallenge ? t(`wakeup.challenge.${stats.hardestChallenge}`) : '–'}
              </dd>
            </div>
          </dl>
        )}
      </CardContent>
    </Card>
  );
}
