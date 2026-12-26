import type { RowOf } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';
import { formatMinutes } from '@/shared/format-minutes';
import { SelectField } from '@/shared/SelectField';
import { withCurrent } from '@/shared/with-current';

/** Dipilih, bukan diketik, supaya tidak ada angka yang ditolak. */
const DAILY = [15, 30, 45, 60, 90, 120, 150, 180, 240, 300, 360, 420, 480, 540, 600, 720];
const WEEKLY = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 50, 60].map(
  (hours) => hours * 60,
);

/** Lama target sehari atau seminggu. */
export function TargetLength({
  period,
  label,
  value,
  saved,
  onChange,
}: {
  period: RowOf<'goals'>['period'];
  /** Pengganti "Lama sehari" di tempat yang judulnya belum menyebut targetnya. */
  label?: string;
  value: number;
  /** Nilai tersimpan, supaya angka lama di luar daftar tetap bisa dipilih. */
  saved: number;
  onChange: (minutes: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <SelectField
      label={label ?? t(`focus.stats.targetLength.${period}`)}
      value={String(value)}
      onChange={(next) => onChange(Number(next))}
    >
      {withCurrent(period === 'daily' ? DAILY : WEEKLY, saved).map((minutes) => (
        <option key={minutes} value={minutes}>
          {formatMinutes(minutes, t)}
        </option>
      ))}
    </SelectField>
  );
}
