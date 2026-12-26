import { Button, ListRow, Section, Skeleton } from '@lazy-breaker/ui';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { usePlatform } from '@/app/use-platform';
import { SelectField } from '@/shared/SelectField';
import type { BackState } from '@/shared/use-back-to';
import { describePrayerReminders, describeReminderChoice } from '../lib/describe';
import { useScheduleContext, useUpdateScheduleSettings } from '../lib/hooks';
import { useReminderStatus } from '../lib/use-reminders';

const SCHEDULE_CHOICES = [[], [0], [5], [10], [15], [30], [60]];
const PRAYER_CHOICES = [[], [0], [5, 0], [10, 0], [15, 0], [10]];

const keyOf = (offsets: readonly number[]) => [...offsets].sort((a, b) => b - a).join(',');

/** Beberapa pengingat jadi satu pilihan; gabungan lain yang sudah tersimpan tetap ada di daftar. */
function OffsetSelect({
  label,
  value,
  choices,
  describe,
  onChange,
}: {
  label: string;
  value: readonly number[];
  choices: readonly (readonly number[])[];
  describe: typeof describeReminderChoice;
  onChange: (offsets: number[]) => void;
}) {
  const { t, i18n } = useTranslation();
  const list = choices.some((c) => keyOf(c) === keyOf(value)) ? choices : [...choices, value];
  return (
    <SelectField
      label={label}
      value={keyOf(value)}
      onChange={(key) => {
        const picked = list.find((c) => keyOf(c) === key);
        if (picked) onChange([...picked]);
      }}
    >
      {list.map((offsets) => (
        <option key={keyOf(offsets)} value={keyOf(offsets)}>
          {describe(offsets, i18n.language, t)}
        </option>
      ))}
    </SelectField>
  );
}

/** Kapan jadwal baru dan sholat diingatkan; `children` = baris menuju pengingat fitur lain. */
export function ReminderTimes({ back, children }: { back: BackState; children?: ReactNode }) {
  const { t } = useTranslation();
  const ctx = useScheduleContext();
  const update = useUpdateScheduleSettings();
  if (!ctx) return <Skeleton className="h-48 w-full" />;
  const { prayer, defaultReminderOffsets } = ctx.settings;
  return (
    <Section id="reminder-times" title={t('schedule.reminders.settings.times')}>
      <ul className="divide-y border-t">
        <li className="py-4">
          <OffsetSelect
            label={t('schedule.reminders.settings.schedule')}
            value={defaultReminderOffsets}
            choices={SCHEDULE_CHOICES}
            describe={describeReminderChoice}
            onChange={(offsets) => update(() => ({ defaultReminderOffsets: offsets }))}
          />
          <p className="mt-2 text-sm text-muted-foreground">
            {t('schedule.reminders.settings.scheduleNote')}
          </p>
        </li>
        <li className="py-4">
          {prayer.enabled && ctx.location ? (
            <OffsetSelect
              label={t('schedule.reminders.settings.prayer')}
              value={prayer.reminderOffsets}
              choices={PRAYER_CHOICES}
              describe={describePrayerReminders}
              onChange={(reminderOffsets) =>
                update((current) => ({ prayer: { ...current.prayer, reminderOffsets } }))
              }
            />
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 flex-[1_1_10rem]">
                <p className="font-medium">{t('schedule.reminders.settings.prayer')}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t(
                    prayer.enabled
                      ? 'schedule.settings.prayer.noLocation'
                      : 'schedule.reminders.settings.prayerOff',
                  )}
                </p>
              </div>
              <Button asChild variant="outline">
                <Link to="/settings/productivity" state={back}>
                  {t('schedule.reminders.settings.prayerSet')}
                </Link>
              </Button>
            </div>
          )}
        </li>
        {children}
      </ul>
    </Section>
  );
}

/** Pengingat di perangkat ini sudah bisa berbunyi atau belum, dan cara menyalakannya (CLAUDE.md §9). */
export function ReminderStatus() {
  const { t } = useTranslation();
  const { guard } = usePlatform();
  const { status, request, openExactAlarmSettings, kind } = useReminderStatus();
  const [busy, setBusy] = useState(false);
  if (status.state === 'loading') return <Skeleton className="h-24 w-full" />;

  const run = (action: () => Promise<unknown>) => () => {
    setBusy(true);
    action()
      .catch((error: unknown) => console.warn('Izin pengingat gagal diproses', error))
      .finally(() => setBusy(false));
  };
  const button = (label: string, action: () => Promise<unknown>) => (
    <Button variant="outline" disabled={busy} onClick={run(action)}>
      {label}
    </Button>
  );

  const key =
    status.state === 'granted' ? (status.exactAlarm === 'granted' ? 'on' : 'late') : status.state;
  const action =
    key === 'prompt'
      ? button(t('schedule.reminders.card.allow'), request)
      : key === 'late'
        ? button(t('schedule.reminders.card.openSettings'), openExactAlarmSettings)
        : key === 'denied' && guard.isSupported()
          ? button(t('schedule.reminders.card.openSettings'), () =>
              guard.openPermissionSettings('notifications'),
            )
          : null;
  const steps = key === 'denied' ? t(`schedule.reminders.settings.steps.${kind}`).split('\n') : [];

  return (
    <Section id="reminder-status" title={t('schedule.reminders.settings.here')}>
      <ul className="border-t">
        <ListRow
          title={t(`schedule.reminders.settings.${key}`)}
          note={
            steps.length > 0 ? (
              <ol className="flex list-decimal flex-col gap-1 pl-5">
                {steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            ) : (
              t(
                key === 'on'
                  ? `schedule.reminders.settings.onNote.${kind}`
                  : `schedule.reminders.settings.${key}Note`,
              )
            )
          }
        >
          {/* Di bawah penjelasannya, supaya kalimatnya tidak terjepit di HP. */}
          {action ? <div className="mt-4">{action}</div> : null}
        </ListRow>
      </ul>
    </Section>
  );
}
