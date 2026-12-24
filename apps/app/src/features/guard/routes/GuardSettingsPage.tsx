import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { WakeExtras } from '@/features/wakeup';
import { Page } from '@/shared/Page';
import { useBackTo } from '@/shared/use-back-to';
import {
  AlwaysAllowedCard,
  NumberRow,
  ServiceCard,
  TimeRow,
  Toggle,
  WarnRow,
} from '../components/SettingsFields';
import {
  updateGuardSettings,
  useGuardSettings,
  type GuardSettingsPatch,
} from '@/app/data/guard-settings';
import { GUARD_CHANGED } from '../lib/use-guard-sync';

/** Pengaturan › Alarm & Kunci (04 §2): kuota, Lazy Lock, darurat, peringatan, rollover. */
export function Component() {
  const { t } = useTranslation();
  const backTo = useBackTo('/guard');
  const settings = useGuardSettings();
  const { db, session } = useData();
  const repo = useRepository('user_settings');

  if (!settings) {
    return (
      <Page title={t('guard.settings.title')} backTo={backTo}>
        <Skeleton className="h-64 w-full max-w-2xl" />
      </Page>
    );
  }

  const save = (patch: GuardSettingsPatch) => {
    if (!repo || !session) return;
    void updateGuardSettings(db, repo, session.userId, patch).then(() =>
      window.dispatchEvent(new Event(GUARD_CHANGED)),
    );
  };
  // key: memasang ulang field saat nilai tersimpan berubah dari perangkat lain.
  const k = (value: unknown) => JSON.stringify(value);

  return (
    <Page
      title={t('guard.settings.title')}
      description={t('guard.settings.description')}
      backTo={backTo}
    >
      <div className="flex max-w-2xl flex-col gap-4">
        <ServiceCard />
        <Card>
          <CardHeader>
            <CardTitle>{t('guard.settings.quotaTitle')}</CardTitle>
            <CardDescription>{t('guard.settings.quotaHint')}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <NumberRow
              key={k(settings.baseDailyMinutes)}
              label={t('guard.settings.base')}
              value={settings.baseDailyMinutes}
              min={0}
              max={1440}
              onSave={(v) => save({ baseDailyMinutes: v })}
            />
            <NumberRow
              key={k(settings.minDailyMinutes)}
              label={t('guard.settings.min')}
              value={settings.minDailyMinutes}
              min={0}
              max={settings.maxDailyMinutes}
              onSave={(v) => save({ minDailyMinutes: v })}
            />
            <NumberRow
              key={k(settings.maxDailyMinutes)}
              label={t('guard.settings.max')}
              value={settings.maxDailyMinutes}
              min={settings.minDailyMinutes}
              max={1440}
              onSave={(v) => save({ maxDailyMinutes: v })}
            />
            <Toggle
              label={t('guard.settings.adaptive')}
              hint={t('guard.settings.adaptiveHint')}
              checked={settings.adaptiveWeekly}
              onChange={(v) => save({ adaptiveWeekly: v })}
            />
            <Toggle
              label={t('guard.settings.rollover')}
              hint={t('guard.settings.rolloverHint', { max: settings.rollover.maxMinutes })}
              checked={settings.rollover.enabled}
              onChange={(v) => save({ rollover: { enabled: v } })}
            />
            <WarnRow
              key={k(settings.warnBeforeMinutes)}
              value={settings.warnBeforeMinutes}
              onSave={(v) => save({ warnBeforeMinutes: v })}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('guard.lazyLock.title')}</CardTitle>
            <CardDescription>{t('guard.settings.lazyLockHint')}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Toggle
              label={t('guard.settings.lazyLockEnabled')}
              checked={settings.lazyLock.enabled}
              onChange={(v) => save({ lazyLock: { enabled: v } })}
            />
            <TimeRow
              key={k(settings.lazyLock.checkTime)}
              label={t('guard.settings.checkTime')}
              value={settings.lazyLock.checkTime}
              onSave={(v) => save({ lazyLock: { checkTime: v } })}
            />
            <NumberRow
              key={k(settings.lazyLock.minProgressPercent)}
              label={t('guard.settings.minProgress')}
              value={settings.lazyLock.minProgressPercent}
              min={0}
              max={100}
              unit="%"
              onSave={(v) => save({ lazyLock: { minProgressPercent: v } })}
            />
            <NumberRow
              key={k(settings.lazyLock.unlockSessionMinutes)}
              label={t('guard.settings.unlockSession')}
              value={settings.lazyLock.unlockSessionMinutes}
              min={1}
              max={240}
              onSave={(v) => save({ lazyLock: { unlockSessionMinutes: v } })}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('guard.settings.emergencyTitle')}</CardTitle>
            <CardDescription>
              {t('guard.settings.emergencyHint', {
                multiplier: settings.penalty.emergencyMultiplier,
              })}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Toggle
              label={t('guard.settings.emergencyEnabled')}
              checked={settings.emergency.enabled}
              onChange={(v) => save({ emergency: { enabled: v } })}
            />
            <NumberRow
              key={k(settings.emergency.maxPerDay)}
              label={t('guard.settings.emergencyMax')}
              value={settings.emergency.maxPerDay}
              min={0}
              max={10}
              unit="×"
              onSave={(v) => save({ emergency: { maxPerDay: v } })}
            />
            <NumberRow
              key={k(settings.emergency.waitSeconds)}
              label={t('guard.settings.emergencyWait')}
              value={settings.emergency.waitSeconds}
              min={0}
              max={600}
              unit={t('guard.settings.seconds')}
              onSave={(v) => save({ emergency: { waitSeconds: v } })}
            />
          </CardContent>
        </Card>
        <AlwaysAllowedCard
          key={k(settings.alwaysAllowed)}
          value={settings.alwaysAllowed}
          onSave={(v) => save({ alwaysAllowed: v })}
        />
        <WakeExtras />
      </div>
    </Page>
  );
}
