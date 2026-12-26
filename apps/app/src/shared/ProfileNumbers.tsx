import type { MonthNumbers } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';
import { formatMinutes } from './format-minutes';

/** Angka bulan ini. Berjajar tanpa kotak, dan turun baris bila hurufnya besar. */
export function ProfileNumbers({ numbers }: { numbers: MonthNumbers }) {
  const { t } = useTranslation();
  const items = [
    { value: formatMinutes(numbers.focusSeconds / 60, t), label: t('profile.focus') },
    { value: t('profile.tasksCount', { count: numbers.tasksDone }), label: t('profile.tasks') },
    { value: t('profile.booksCount', { count: numbers.booksWritten }), label: t('profile.books') },
  ];
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-4 sm:gap-x-10">
      {items.map(({ value, label }) => (
        <div key={label} className="flex flex-col-reverse">
          <dt className="mt-1 text-xs text-muted-foreground">{label}</dt>
          <dd className="text-base font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
