import { ListRow, ROW_LINK_CLASS, Section } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatMinutes } from '@/shared/format-minutes';
import { RowArrow } from '@/shared/RowArrow';
import { SelectField } from '@/shared/SelectField';
import type { BackState } from '@/shared/use-back-to';
import { withCurrent } from '@/shared/with-current';
import { useUpdateScheduleSettings, type ScheduleContext, type ScheduleRows } from '../lib/hooks';
import { clockPlus, formatWallClock } from '../lib/time';

const LEAST = [300, 330, 360, 390, 420, 450, 480, 510, 540];

/** Bagian Tidur di Pengaturan Produktif: jam tidurnya, dan kapan dianggap kurang (03 §5). */
export function SleepSettings({
  ctx,
  rows,
  back,
}: {
  ctx: ScheduleContext;
  rows: ScheduleRows;
  back: BackState;
}) {
  const { t, i18n } = useTranslation();
  const update = useUpdateScheduleSettings();

  const least = ctx.settings.sleep.minHealthyMinutes;
  const sleep = rows.events.find((e) => e.kind === 'sleep' && e.is_active);
  const clock = (time: string) => formatWallClock(time, i18n.language);
  return (
    <Section id="sleep-settings" title={t('schedule.settings.sleep.title')}>
      <ul className="divide-y border-t">
        <ListRow
          title={
            <Link
              to="/schedule/new?kind=sleep"
              // Yang baru dibuat pun pulang ke sini, bukan ke tanggalnya di kalender.
              state={{ ...back, saved: back.back } satisfies BackState}
              className={ROW_LINK_CLASS}
            >
              {t('schedule.sleepTitle')}
            </Link>
          }
          note={
            sleep?.start_time
              ? t('schedule.detail.hours', {
                  start: clock(sleep.start_time),
                  end: clock(clockPlus(sleep.start_time, sleep.duration_minutes)),
                })
              : t('schedule.settings.sleep.unset')
          }
          control={<RowArrow />}
        />
        <li className="py-4">
          <SelectField
            label={t('schedule.settings.sleep.least')}
            value={String(least)}
            onChange={(value) =>
              update((current) => ({
                sleep: { ...current.sleep, minHealthyMinutes: Number(value) },
              }))
            }
          >
            <option value="0">{t('schedule.settings.sleep.never')}</option>
            {withCurrent(LEAST, least)
              .filter((minutes) => minutes > 0)
              .map((minutes) => (
                <option key={minutes} value={minutes}>
                  {formatMinutes(minutes, t)}
                </option>
              ))}
          </SelectField>
          <p className="mt-2 text-sm text-muted-foreground">
            {t('schedule.settings.sleep.leastNote')}
          </p>
        </li>
      </ul>
    </Section>
  );
}
