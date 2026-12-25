import type { MonthNumbers } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';
import { formatMinutes } from './format-minutes';

/** Angka bulan ini berjajar dalam satu kartu. */
export function ProfileNumbers({ numbers }: { numbers: MonthNumbers }) {
  const { t } = useTranslation();
  const items = [
    { value: formatMinutes(numbers.focusSeconds / 60, t), label: t('profile.focus') },
    { value: t('profile.tasksCount', { count: numbers.tasksDone }), label: t('profile.tasks') },
    { value: t('profile.booksCount', { count: numbers.booksWritten }), label: t('profile.books') },
  ];
  return (
    <dl className="grid auto-cols-fr grid-flow-col divide-x rounded-lg border bg-card py-4">
      {items.map(({ value, label }) => (
        <div key={label} className="flex flex-col-reverse px-2 text-center">
          <dt className="mt-0.5 text-xs text-muted-foreground">{label}</dt>
          <dd className="font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
