import { addDays, dayOfWeek, type LocalDay } from '@lazy-breaker/core';
import { Button, ListRow, ROW_LINK_CLASS, Section } from '@lazy-breaker/ui';
import { ChevronRight, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { BackState } from '@/shared/use-back-to';
import { scheduleLink } from '../lib/prefill';

/** Ajakan untuk yang belum punya jadwal: contoh yang tinggal diketuk lalu diubah. */
export function FirstSchedule({
  today,
  here,
  className,
}: {
  today: LocalDay;
  here: string;
  className?: string;
}) {
  const { t } = useTranslation();
  const state: BackState = { back: here };
  const saturday = addDays(today, (6 - dayOfWeek(today) + 7) % 7 || 7);
  const examples = [
    {
      key: 'class',
      category: 'kuliah',
      startTime: '08:00',
      durationMinutes: 100,
      repeat: ['MO', 'WE'],
    },
    {
      key: 'sport',
      category: 'olahraga',
      startTime: '06:00',
      durationMinutes: 60,
      repeat: ['SA'],
      day: saturday,
    },
    { key: 'visit', startTime: '10:00', durationMinutes: 60, day: addDays(today, 1) },
  ] as const;
  return (
    <Section id="first-schedule" title={t('schedule.first.title')} className={className}>
      <p className="text-sm text-muted-foreground">{t('schedule.first.body')}</p>
      <ul className="mt-4 max-w-2xl divide-y border-y">
        {examples.map(({ key, ...prefill }) => (
          <ListRow
            key={key}
            title={
              <Link
                to={scheduleLink({ ...prefill, title: t(`schedule.first.examples.${key}.title`) })}
                state={state}
                className={ROW_LINK_CLASS}
              >
                {t(`schedule.first.examples.${key}.title`)}
              </Link>
            }
            note={t(`schedule.first.examples.${key}.when`)}
            control={
              <ChevronRight
                aria-hidden="true"
                className="size-[18px] text-muted-foreground"
                strokeWidth={1.75}
              />
            }
          />
        ))}
      </ul>
      <Button asChild size="lg" className="mt-6">
        <Link to="/schedule/new" state={state}>
          <Plus aria-hidden="true" strokeWidth={1.75} />
          {t('schedule.first.own')}
        </Link>
      </Button>
    </Section>
  );
}
