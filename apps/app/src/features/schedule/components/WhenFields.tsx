import { parseClock, WEEKDAYS, type LocalDay, type RepeatSpec } from '@lazy-breaker/core';
import { TextField } from '@lazy-breaker/ui';
import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { formatMinutes } from '@/shared/format-minutes';
import { SelectField } from '@/shared/SelectField';
import {
  chooseRepeat,
  endTimeOf,
  isRepeating,
  minutesBetween,
  moveStart,
  repeatChoice,
  weekdayOf,
  type EventDraft,
  type RepeatChoice,
} from '../lib/draft';
import { Toggle } from './Toggle';
import { ToggleChip } from '@/shared/ToggleChip';

/** Dua isian berdampingan; di layar 320px satu kolom karena tanggalnya tidak muat. */
const PAIR = 'grid items-start gap-4 min-[360px]:grid-cols-2';

/**
 * Kapan: tanggal, jam mulai dan selesai, lalu pengulangannya. Dipakai formulir jadwal, jam tidur, dan
 * rapat tim, supaya ketiganya sama.
 */
export function WhenFields({
  draft,
  onChange,
  errors,
  day,
  allDay = false,
  beside,
}: {
  draft: EventDraft;
  onChange: (draft: EventDraft) => void;
  errors: readonly string[];
  /** Kejadian yang sedang diubah. */
  day?: LocalDay;
  /** Menawarkan "Sepanjang hari". */
  allDay?: boolean;
  /** Isian di samping tanggal. */
  beside?: ReactNode;
}) {
  const { t } = useTranslation();
  const lengthId = useId();
  const { sleep } = draft;
  const set = (patch: Partial<EventDraft>) => onChange({ ...draft, ...patch });
  const length = formatMinutes(draft.durationMinutes, t);
  const overnight = parseClock(draft.startTime) + draft.durationMinutes >= 1440;

  return (
    <>
      {sleep ? null : (
        <div className={PAIR}>
          <TextField
            label={t(isRepeating(draft) ? 'schedule.form.startDate' : 'schedule.form.date')}
            type="date"
            value={draft.startDate}
            onChange={(e) => e.target.value && onChange(moveStart(draft, e.target.value))}
          />
          {beside}
        </div>
      )}

      <div className="flex flex-col gap-2">
        {draft.allDay ? null : (
          <>
            <div className={PAIR}>
              <TextField
                label={t(sleep ? 'schedule.form.sleepTime' : 'schedule.form.time')}
                type="time"
                value={draft.startTime}
                aria-describedby={lengthId}
                onChange={(e) =>
                  e.target.value &&
                  // Jam tidur digeser tanpa menggeser jam bangun; kegiatan lain lamanya yang tetap.
                  set(
                    sleep
                      ? {
                          startTime: e.target.value,
                          durationMinutes: minutesBetween(e.target.value, endTimeOf(draft)),
                        }
                      : { startTime: e.target.value },
                  )
                }
              />
              <TextField
                label={t(sleep ? 'schedule.form.wakeTime' : 'schedule.form.endTime')}
                type="time"
                value={endTimeOf(draft)}
                aria-describedby={lengthId}
                onChange={(e) =>
                  e.target.value &&
                  set({ durationMinutes: minutesBetween(draft.startTime, e.target.value) })
                }
              />
            </div>
            <p id={lengthId} className="text-sm text-muted-foreground">
              {sleep
                ? t('schedule.form.sleepLength', { time: length })
                : overnight
                  ? t('schedule.form.overnight', { time: length })
                  : length}
            </p>
          </>
        )}
        {allDay ? (
          <Toggle
            checked={draft.allDay}
            onChange={(on) => set({ allDay: on })}
            label={t('schedule.form.allDay')}
          />
        ) : null}
      </div>

      {sleep ? null : <RepeatFields {...{ draft, onChange, errors, day }} />}
    </>
  );
}

const CHOICES: readonly RepeatChoice[] = ['none', 'daily', 'weekly', 'monthly', 'other'];

function RepeatFields({
  draft,
  onChange,
  errors,
  day,
}: {
  draft: EventDraft;
  onChange: (draft: EventDraft) => void;
  errors: readonly string[];
  day?: LocalDay | undefined;
}) {
  const { t } = useTranslation();
  const choice = repeatChoice(draft);
  return (
    <div className="flex flex-col gap-4">
      <div className={PAIR}>
        <SelectField
          label={t('schedule.form.repeat')}
          value={choice}
          onChange={(next) => onChange(chooseRepeat(draft, next as RepeatChoice, day))}
        >
          {(choice === 'rule' ? [...CHOICES, choice] : CHOICES).map((c) => (
            <option key={c} value={c}>
              {t(`schedule.repeat.choices.${c}`)}
            </option>
          ))}
        </SelectField>
        {choice === 'none' ? null : (
          <TextField
            label={t('schedule.form.until')}
            type="date"
            value={draft.untilDate ?? ''}
            min={draft.startDate}
            error={errors.includes('until') ? t('schedule.form.errors.until') : null}
            onChange={(e) => onChange({ ...draft, untilDate: e.target.value || null })}
          />
        )}
      </div>
      {draft.repeat ? (
        <PatternFields
          repeat={draft.repeat}
          startDate={draft.startDate}
          custom={choice === 'other'}
          daysMissing={errors.includes('days')}
          onChange={(repeat) => onChange({ ...draft, repeat })}
        />
      ) : null}
    </div>
  );
}

/** Rincian pola: "Setiap [3] [minggu]", hari apa saja, atau tanggal berapa (03 §3.2). */
function PatternFields({
  repeat,
  startDate,
  custom,
  daysMissing,
  onChange,
}: {
  repeat: RepeatSpec;
  startDate: LocalDay;
  /** "Atur sendiri": selang dan satuannya ikut bisa diubah. */
  custom: boolean;
  daysMissing: boolean;
  onChange: (repeat: RepeatSpec) => void;
}) {
  const { t } = useTranslation();
  const monthDay = Number(startDate.slice(8, 10));
  const weekday = weekdayOf(startDate);
  const nth = Math.min(4, Math.ceil(monthDay / 7)) as 1 | 2 | 3 | 4;
  const { interval } = repeat;

  function setFreq(freq: RepeatSpec['freq']) {
    if (freq === 'weekly') onChange({ freq, interval, days: [weekday] });
    else if (freq === 'monthly') onChange({ freq, interval, monthDay });
    else onChange({ freq, interval });
  }

  return (
    <>
      {custom ? (
        <div className={PAIR}>
          <TextField
            label={t('schedule.repeat.every')}
            type="number"
            inputMode="numeric"
            min={1}
            max={99}
            value={interval}
            onChange={(e) =>
              onChange({
                ...repeat,
                interval: Math.max(1, Math.min(99, Number(e.target.value) || 1)),
              })
            }
          />
          <SelectField
            label={t('schedule.repeat.unit')}
            value={repeat.freq}
            onChange={(v) => setFreq(v as RepeatSpec['freq'])}
          >
            {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((f) => (
              <option key={f} value={f}>
                {t(`schedule.repeat.freq.${f}`)}
              </option>
            ))}
          </SelectField>
        </div>
      ) : null}
      {repeat.freq === 'weekly' ? (
        <fieldset aria-describedby={daysMissing ? 'days-error' : undefined}>
          <legend className="mb-2 text-sm font-medium">{t('schedule.repeat.onDays')}</legend>
          <div className="grid max-w-md grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1">
            {WEEKDAYS.map((d) => (
              <ToggleChip
                key={d}
                className="px-0"
                checked={repeat.days.includes(d)}
                onChange={(on) =>
                  onChange({
                    ...repeat,
                    days: on ? [...repeat.days, d] : repeat.days.filter((other) => other !== d),
                  })
                }
              >
                {t(`schedule.weekdays.${d}`)}
              </ToggleChip>
            ))}
          </div>
          {daysMissing ? (
            <p id="days-error" role="alert" className="mt-2 text-sm font-medium text-destructive">
              {t('schedule.form.errors.days')}
            </p>
          ) : null}
        </fieldset>
      ) : null}
      {repeat.freq === 'monthly' ? (
        <ChoiceGroup
          name="monthly-mode"
          legend={t('schedule.repeat.monthlyMode')}
          value={'monthDay' in repeat ? 'monthDay' : 'weekday'}
          onChange={(mode) =>
            onChange(
              mode === 'monthDay'
                ? { freq: 'monthly', interval, monthDay }
                : { freq: 'monthly', interval, weekdays: [{ nth, day: weekday }] },
            )
          }
          options={[
            {
              value: 'monthDay',
              label: t('schedule.repeat.monthDay', {
                day: 'monthDay' in repeat ? repeat.monthDay : monthDay,
              }),
            },
            {
              value: 'weekday',
              label: t('schedule.repeat.nthWeekday', {
                nth: t(`schedule.repeat.nth.${nth}`),
                weekday: t(`schedule.weekdaysLong.${weekday}`),
              }),
            },
          ]}
        />
      ) : null}
    </>
  );
}
