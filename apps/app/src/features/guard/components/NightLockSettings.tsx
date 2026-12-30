import type { GuardSettings } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';
import type { GuardSettingsPatch } from '@/app/data/guard-settings';
import { formatWallClock } from '@/features/schedule';
import { formatMinutesLong } from '@/shared/format-minutes';
import { SelectRow, TimeRow } from '@/shared/SettingRows';
import { withCurrent } from '@/shared/with-current';
import { RuleSection } from './RuleSection';

/** Kunci malam (04 §2.5): kapan mulai, seberapa kurang fokusnya, dan cara membukanya lagi. */
export function NightLockSettings({
  lock,
  dailyTargetMinutes,
  onSave,
}: {
  lock: GuardSettings['lazyLock'];
  dailyTargetMinutes: number;
  onSave: (patch: GuardSettingsPatch) => void;
}) {
  const { t, i18n } = useTranslation();
  const required = (percent: number) =>
    formatMinutesLong(Math.ceil((dailyTargetMinutes * percent) / 100), t);
  return (
    <RuleSection
      id="guard-set-night"
      title={t('guard.settings.night')}
      note={
        lock.enabled
          ? t('guard.settings.nightOn', {
              time: formatWallClock(lock.checkTime, i18n.language),
              percent: lock.minProgressPercent,
              unlock: formatMinutesLong(lock.unlockSessionMinutes, t),
            })
          : t('guard.settings.nightOff')
      }
      checked={lock.enabled}
      onChange={(enabled) => onSave({ lazyLock: { enabled } })}
    >
      <TimeRow
        label={t('guard.settings.nightTime')}
        value={lock.checkTime}
        onChange={(checkTime) => onSave({ lazyLock: { checkTime } })}
      />
      <SelectRow
        label={t('guard.settings.nightRequired')}
        value={String(lock.minProgressPercent)}
        onChange={(v) => onSave({ lazyLock: { minProgressPercent: Number(v) } })}
      >
        {withCurrent([10, 20, 30, 50, 75, 100], lock.minProgressPercent).map((percent) => (
          <option key={percent} value={percent}>
            {t('guard.settings.nightRequiredChoice', { time: required(percent), percent })}
          </option>
        ))}
      </SelectRow>
      <SelectRow
        label={t('guard.settings.nightUnlock')}
        value={String(lock.unlockSessionMinutes)}
        onChange={(v) => onSave({ lazyLock: { unlockSessionMinutes: Number(v) } })}
      >
        {withCurrent([15, 25, 45, 60], lock.unlockSessionMinutes).map((n) => (
          <option key={n} value={n}>
            {formatMinutesLong(n, t)}
          </option>
        ))}
      </SelectRow>
    </RuleSection>
  );
}
