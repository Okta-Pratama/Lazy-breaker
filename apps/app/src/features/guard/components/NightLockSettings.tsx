import type { GuardSettings } from '@lazy-breaker/core';
import { TextField } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import type { GuardSettingsPatch } from '@/app/data/guard-settings';
import { formatWallClock } from '@/features/schedule';
import { formatMinutes } from '@/shared/format-minutes';
import { SelectField } from '@/shared/SelectField';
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
    formatMinutes(Math.ceil((dailyTargetMinutes * percent) / 100), t);
  return (
    <RuleSection
      id="guard-set-night"
      title={t('guard.settings.night')}
      note={
        lock.enabled
          ? t('guard.settings.nightOn', {
              time: formatWallClock(lock.checkTime, i18n.language),
              required: required(lock.minProgressPercent),
              unlock: formatMinutes(lock.unlockSessionMinutes, t),
            })
          : t('guard.settings.nightOff')
      }
      checked={lock.enabled}
      onChange={(enabled) => onSave({ lazyLock: { enabled } })}
    >
      <TextField
        label={t('guard.settings.nightTime')}
        type="time"
        inputClassName="max-w-40"
        value={lock.checkTime}
        onChange={(e) => {
          if (/^\d{2}:\d{2}$/.test(e.target.value))
            onSave({ lazyLock: { checkTime: e.target.value } });
        }}
      />
      <SelectField
        label={t('guard.settings.nightRequired')}
        value={String(lock.minProgressPercent)}
        onChange={(v) => onSave({ lazyLock: { minProgressPercent: Number(v) } })}
      >
        {withCurrent([10, 20, 30, 50, 75, 100], lock.minProgressPercent).map((percent) => (
          <option key={percent} value={percent}>
            {t('guard.settings.nightRequiredChoice', { time: required(percent), percent })}
          </option>
        ))}
      </SelectField>
      <SelectField
        label={t('guard.settings.nightUnlock')}
        value={String(lock.unlockSessionMinutes)}
        onChange={(v) => onSave({ lazyLock: { unlockSessionMinutes: Number(v) } })}
      >
        {withCurrent([15, 25, 45, 60], lock.unlockSessionMinutes).map((n) => (
          <option key={n} value={n}>
            {formatMinutes(n, t)}
          </option>
        ))}
      </SelectField>
    </RuleSection>
  );
}
