import type { RowOf } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';
import { formatMinutes } from '@/shared/format-minutes';
import { SelectField } from '@/shared/SelectField';
import { targetChoices } from '../lib/target-choices';

/** Lama target sehari atau seminggu. */
export function TargetLength({
  period,
  value,
  saved,
  onChange,
}: {
  period: RowOf<'goals'>['period'];
  value: number;
  /** Nilai tersimpan, supaya angka lama di luar daftar tetap bisa dipilih. */
  saved: number;
  onChange: (minutes: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <SelectField
      label={t(`focus.stats.targetLength.${period}`)}
      value={String(value)}
      onChange={(next) => onChange(Number(next))}
    >
      {targetChoices(period, saved).map((minutes) => (
        <option key={minutes} value={minutes}>
          {formatMinutes(minutes, t)}
        </option>
      ))}
    </SelectField>
  );
}
