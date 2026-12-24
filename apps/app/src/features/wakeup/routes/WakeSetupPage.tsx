import type { WakePermissions, WakePermissionType } from '@lazy-breaker/platform';
import { Button, Card, CardContent, Skeleton } from '@lazy-breaker/ui';
import { AlarmClock, Bell, Camera, CheckCircle2, MonitorUp, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { usePlatform } from '@/app/use-platform';
import { Page, UnsupportedOnPlatform } from '@/shared/Page';

const STEPS: { type: WakePermissionType; icon: LucideIcon }[] = [
  { type: 'exactAlarm', icon: AlarmClock },
  { type: 'fullScreenIntent', icon: MonitorUp },
  { type: 'notifications', icon: Bell },
  { type: 'camera', icon: Camera },
];

/** Setiap izin dijelaskan dulu, baru layar sistemnya dibuka (CLAUDE.md §9, 08 §3). */
export function Component() {
  const { t } = useTranslation();
  const platform = usePlatform();
  const navigate = useNavigate();
  const native = platform.wakeAlarm.isSupported();
  const [permissions, setPermissions] = useState<WakePermissions | null>(null);
  const [index, setIndex] = useState(0);

  const refresh = useCallback(
    () =>
      platform.wakeAlarm
        .getPermissionStatus()
        .then(setPermissions)
        .catch(() => setPermissions(null)),
    [platform],
  );

  useEffect(() => {
    if (!native) return;
    // Kembali dari layar pengaturan sistem → baca ulang izin.
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    onVisible();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [native, refresh]);

  if (!native) {
    return (
      <Page title={t('wakeup.setup.title')} backTo="/wakeup">
        <UnsupportedOnPlatform feature={t('wakeup.title')} capability="wakeUp" />
      </Page>
    );
  }
  if (!permissions) {
    return (
      <Page title={t('wakeup.setup.title')} backTo="/wakeup">
        <Skeleton className="h-64 w-full max-w-xl" />
      </Page>
    );
  }

  const step = STEPS[index] ?? STEPS[0];
  if (!step) return null;
  const Icon = step.icon;
  const granted = permissions[step.type];
  const last = index === STEPS.length - 1;
  const next = () => (last ? void navigate('/wakeup') : setIndex(index + 1));

  return (
    <Page title={t('wakeup.setup.title')} backTo="/wakeup">
      <Card className="max-w-xl">
        <CardContent className="flex flex-col gap-4 p-6">
          <p className="text-sm text-muted-foreground">
            {t('wakeup.setup.progress', { current: index + 1, total: STEPS.length })}
          </p>
          <div className="flex size-12 items-center justify-center rounded-md bg-accent text-accent-foreground">
            <Icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
          </div>
          <h2 className="text-base font-semibold">{t(`wakeup.setup.${step.type}.title`)}</h2>
          <p className="text-sm">{t(`wakeup.setup.${step.type}.why`)}</p>
          {granted ? (
            <p role="status" className="flex items-center gap-2 text-sm text-emerald-600">
              <CheckCircle2 aria-hidden="true" className="size-4" />
              {t('wakeup.setup.granted')}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {granted ? (
              <Button onClick={next}>
                {last ? t('wakeup.setup.done') : t('wakeup.setup.next')}
              </Button>
            ) : (
              <>
                <Button
                  onClick={() => {
                    void platform.wakeAlarm
                      .openPermissionSettings(step.type)
                      .then(refresh)
                      .catch(() => undefined);
                  }}
                >
                  {t('wakeup.setup.open')}
                </Button>
                <Button variant="ghost" onClick={next}>
                  {last ? t('wakeup.setup.done') : t('wakeup.setup.skip')}
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </Page>
  );
}
