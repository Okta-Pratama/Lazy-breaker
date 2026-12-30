import type { GuardSettings } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';
import type { GuardSettingsPatch } from '@/app/data/guard-settings';
import { formatMinutesLong } from '@/shared/format-minutes';
import { SelectRow } from '@/shared/SettingRows';
import { withCurrent } from '@/shared/with-current';
import { RuleSection } from './RuleSection';

/** Buka darurat (04 §2.4): boleh atau tidak, berapa kali, dan jeda sebelum terbuka. */
export function EmergencySettings({
  emergency: { enabled, grantMinutes, maxPerDay, waitSeconds },
  costMultiplier,
  onSave,
}: {
  emergency: GuardSettings['emergency'];
  costMultiplier: number;
  onSave: (patch: GuardSettingsPatch) => void;
}) {
  const { t } = useTranslation();
  const wait = (seconds: number) =>
    seconds === 0
      ? t('guard.settings.noWait')
      : seconds % 60 === 0
        ? formatMinutesLong(seconds / 60, t)
        : t('guard.settings.seconds', { count: seconds });
  return (
    <RuleSection
      id="guard-set-emergency"
      title={t('guard.settings.emergency')}
      note={
        enabled
          ? t('guard.settings.emergencyOn', {
              grant: formatMinutesLong(grantMinutes, t),
              times: t('guard.stats.times', { count: maxPerDay }),
              cost: formatMinutesLong(Math.round(grantMinutes * costMultiplier), t),
            })
          : t('guard.settings.emergencyOff')
      }
      checked={enabled}
      onChange={(on) => onSave({ emergency: { enabled: on } })}
    >
      <SelectRow
        label={t('guard.settings.emergencyMax')}
        value={String(maxPerDay)}
        onChange={(v) => onSave({ emergency: { maxPerDay: Number(v) } })}
      >
        {withCurrent([1, 2, 3, 5], maxPerDay).map((count) => (
          <option key={count} value={count}>
            {t('guard.stats.times', { count })}
          </option>
        ))}
      </SelectRow>
      <SelectRow
        label={t('guard.settings.emergencyWait')}
        value={String(waitSeconds)}
        onChange={(v) => onSave({ emergency: { waitSeconds: Number(v) } })}
      >
        {withCurrent([0, 10, 30, 60, 120], waitSeconds).map((n) => (
          <option key={n} value={n}>
            {wait(n)}
          </option>
        ))}
      </SelectRow>
    </RuleSection>
  );
}
