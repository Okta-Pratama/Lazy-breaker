import { PRAYER_ORDER, TONE_SOUNDS, type RowOf } from '@lazy-breaker/core';
import { Button, cn, Switch } from '@lazy-breaker/ui';
import { Volume2 } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { usePlatform } from '@/app/use-platform';
import { CARD_CLASS } from '@/shared/card';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { Fold } from '@/shared/Fold';
import { formatMinutes } from '@/shared/format-minutes';
import { SelectField } from '@/shared/SelectField';
import { ToggleChip } from '@/shared/ToggleChip';
import type { BackState } from '@/shared/use-back-to';
import { withCurrent } from '@/shared/with-current';
import {
  linkKind,
  momentChoices,
  momentKey,
  parseMoment,
  pickEvent,
  pickMode,
  STOP_MODES,
  stopMode,
  stopPatch,
  type AlarmDraft,
  type DraftError,
  type Moment,
} from '../lib/alarm-draft';
import { describeEvery, describeMoment } from '../lib/describe';
import { previewSound } from '../lib/preview-sound';
import { useWakePermissions } from '../lib/use-wake-permissions';

const PAIR = 'grid items-start gap-x-4 gap-y-6 sm:grid-cols-2';
const TIME_MODES = ['fixed', 'linked_event', 'linked_prayer'] as const;
const WEEK = [1, 2, 3, 4, 5, 6, 7];
const RAMP = [0, 15, 30, 60];
const SNOOZE = [0, 1, 2, 3];
const MAX_RING = [5, 10, 15, 30];
const PREVIEW_SECONDS = 3;

/** Isian alarm (08 §2): kapan berbunyi, namanya, cara mematikannya, lalu suara dan tunda. */
export function AlarmForm({
  draft,
  autoName,
  onChange,
  errors,
  events,
  status,
}: {
  draft: AlarmDraft;
  /** Nama yang dipakai bila namanya dikosongkan. */
  autoName: string;
  onChange: (patch: Partial<AlarmDraft>) => void;
  errors: readonly DraftError[];
  /** Jadwal yang bisa diikuti (punya jam, bukan seharian). */
  events: readonly RowOf<'events'>[];
  /** Kapan berbunyi bila disimpan sekarang, tepat di bawah jamnya. */
  status: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const error = (key: DraftError) => (errors.includes(key) ? t(`wakeup.form.errors.${key}`) : null);

  return (
    <div className="flex max-w-2xl min-w-0 flex-col gap-4">
      <ChoiceGroup
        name="time-mode"
        variant="tabs"
        className="max-sm:[&>label]:px-1"
        legend={t('wakeup.form.timeMode')}
        value={draft.timeMode}
        onChange={(mode) => onChange(pickMode(draft, mode, events))}
        options={TIME_MODES.map((value) => ({ value, labelKey: `wakeup.form.modes.${value}` }))}
      />

      <div className={cn(CARD_CLASS, 'py-5')}>
        {draft.timeMode === 'fixed' ? (
          <>
            <TimeField
              value={draft.time}
              error={error('timeRequired')}
              onChange={(time) => onChange({ time })}
            />
            {status}
            <fieldset className="mt-4">
              <legend className="sr-only">{t('wakeup.form.repeat')}</legend>
              <div className="mx-auto grid max-w-md grid-cols-[repeat(auto-fit,minmax(1.875rem,1fr))] gap-1">
                {WEEK.map((day) => (
                  <ToggleChip
                    key={day}
                    className={cn(
                      'min-w-0 border-transparent px-0',
                      draft.repeatDays.includes(day)
                        ? 'border-transparent bg-sky-soft text-sky'
                        : 'text-muted-foreground',
                    )}
                    checked={draft.repeatDays.includes(day)}
                    onChange={(on) =>
                      onChange({
                        repeatDays: on
                          ? [...draft.repeatDays, day]
                          : draft.repeatDays.filter((d) => d !== day),
                      })
                    }
                  >
                    {t(`wakeup.days.${String(day)}`)}
                  </ToggleChip>
                ))}
              </div>
              <p className="mt-2 text-center text-sm text-muted-foreground">
                {draft.repeatDays.length === 0
                  ? t('wakeup.form.onceHint')
                  : `${describeEvery(draft.repeatDays, i18n.language, t)}.`}
              </p>
            </fieldset>
          </>
        ) : draft.timeMode === 'linked_event' ? (
          <EventFields {...{ draft, onChange, events }} error={error('eventRequired')} />
        ) : (
          <div className={PAIR}>
            <SelectField
              label={t('wakeup.form.prayer')}
              value={draft.linkedPrayer}
              onChange={(value) => {
                const linkedPrayer = PRAYER_ORDER.find((p) => p === value);
                if (linkedPrayer) onChange({ linkedPrayer });
              }}
            >
              {PRAYER_ORDER.map((p) => (
                <option key={p} value={p}>
                  {t(`schedule.prayers.${p}`)}
                </option>
              ))}
            </SelectField>
            <MomentField
              choices={momentChoices('prayer', { anchor: 'start', offset: draft.offsetMinutes })}
              current={{ anchor: 'start', offset: draft.offsetMinutes }}
              say={(m) =>
                describeMoment('prayer', m, t, t(`schedule.prayers.${draft.linkedPrayer}`))
              }
              onChange={({ offset }) => onChange({ offsetMinutes: offset })}
            />
          </div>
        )}
        {draft.timeMode === 'fixed' ? null : status}
      </div>

      <StopField draft={draft} onChange={onChange} />
      <div className={cn(CARD_CLASS, 'pt-3 pb-1')}>
        <NameField
          value={draft.label}
          placeholder={autoName}
          onChange={(label) => onChange({ label })}
        />
        <SoundFields draft={draft} onChange={onChange} />
      </div>
    </div>
  );
}

function EventFields({
  draft,
  onChange,
  events,
  error,
}: {
  draft: AlarmDraft;
  onChange: (patch: Partial<AlarmDraft>) => void;
  events: readonly RowOf<'events'>[];
  error: string | null;
}) {
  const { t } = useTranslation();
  if (events.length === 0) {
    const back: BackState = { back: '/wakeup/new?follow=event' };
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 text-sm">
        <p className="min-w-0 flex-[1_1_12rem] text-muted-foreground">
          {t('wakeup.form.noEvents')}
        </p>
        <Button asChild variant="outline">
          <Link to="/schedule/new" state={back}>
            {t('wakeup.form.addEvent')}
          </Link>
        </Button>
      </div>
    );
  }
  const event = events.find((e) => e.id === draft.linkedEventId);
  const moment: Moment = { anchor: draft.linkedAnchor, offset: draft.offsetMinutes };
  return (
    <div className={PAIR}>
      <SelectField
        label={t('wakeup.form.event')}
        value={event?.id ?? ''}
        error={error}
        onChange={(id) =>
          onChange(
            pickEvent(
              draft,
              events.find((e) => e.id === id),
              event,
            ),
          )
        }
      >
        {event ? null : <option value="">{t('wakeup.form.eventPlaceholder')}</option>}
        {events.map((e) => (
          <option key={e.id} value={e.id}>
            {e.title}
          </option>
        ))}
      </SelectField>
      <MomentField
        choices={momentChoices(linkKind(event), moment)}
        current={moment}
        say={(m) => describeMoment(linkKind(event), m, t)}
        onChange={({ anchor, offset }) => onChange({ linkedAnchor: anchor, offsetMinutes: offset })}
      />
    </div>
  );
}

/** "Berbunyi: 30 mnt sebelum mulai" — satu pilihan, bukan patokan dan geseran terpisah (T34). */
function MomentField({
  choices,
  current,
  say,
  onChange,
}: {
  choices: readonly Moment[];
  current: Moment;
  say: (moment: Moment) => string;
  onChange: (moment: Moment) => void;
}) {
  const { t } = useTranslation();
  return (
    <SelectField
      label={t('wakeup.form.moment')}
      value={momentKey(current)}
      onChange={(key) => onChange(parseMoment(key))}
    >
      {choices.map((m) => (
        <option key={momentKey(m)} value={momentKey(m)}>
          {say(m)}
        </option>
      ))}
    </SelectField>
  );
}

function StopField({
  draft,
  onChange,
}: {
  draft: AlarmDraft;
  onChange: (patch: Partial<AlarmDraft>) => void;
}) {
  const { t } = useTranslation();
  const { permissions, open } = useWakePermissions();
  const mode = stopMode(draft);
  return (
    <div className={cn(CARD_CLASS, 'pb-4')}>
      <fieldset className="min-w-0">
        <legend className="font-semibold">{t('wakeup.form.stop')}</legend>
        <div className="divide-y">
          {STOP_MODES.map((value) => (
            <StopChoice
              key={value}
              value={value}
              checked={value === mode}
              onPick={() => onChange(stopPatch(value))}
            />
          ))}
        </div>
      </fieldset>
      <p className="border-t pt-3 text-sm text-muted-foreground">
        {t(mode === 'math' ? 'wakeup.form.mathHint' : 'wakeup.form.faceHint')}
      </p>
      {mode !== 'math' && permissions?.camera === false ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3 text-sm">
          <p className="min-w-0 flex-[1_1_12rem]">{t('wakeup.form.cameraNeeded')}</p>
          <Button type="button" variant="outline" onClick={() => open('camera')}>
            {t('wakeup.form.grantCamera')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/** Radio asli dengan keterangan singkat, supaya bedanya terbaca tanpa mencobanya satu per satu. */
function StopChoice({
  value,
  checked,
  onPick,
}: {
  value: (typeof STOP_MODES)[number];
  checked: boolean;
  onPick: () => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div className="relative flex gap-3.5 py-3">
      <input
        id={id}
        type="radio"
        name="stop-mode"
        value={value}
        checked={checked}
        aria-describedby={`${id}-hint`}
        onChange={onPick}
        className="mt-0.5 size-5 shrink-0 appearance-none rounded-full border-2 border-input outline-none checked:border-[6px] checked:border-sky focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
      />
      <div className="min-w-0">
        <label
          htmlFor={id}
          className={cn(
            'cursor-pointer leading-snug after:absolute after:inset-0',
            checked ? 'font-semibold' : 'font-medium',
          )}
        >
          {t(`wakeup.form.stopMode.${value}`)}
        </label>
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {t(`wakeup.form.stopNote.${value}`)}
        </p>
      </div>
    </div>
  );
}

/** Jamnya besar di tengah kartu: itu yang paling sering diubah. */
function TimeField({
  value,
  error,
  onChange,
}: {
  value: string;
  error: string | null;
  onChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div className="text-center">
      <label htmlFor={id} className="sr-only">
        {t('wakeup.form.time')}
      </label>
      <input
        id={id}
        type="time"
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className="mx-auto block max-w-full rounded-md bg-transparent px-2 text-center text-[3.25rem] leading-tight font-semibold tracking-tight tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-calendar-picker-indicator]:size-6 max-sm:[&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-date-and-time-value]:text-center"
      />
      {error ? (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function NameField({
  value,
  placeholder,
  onChange,
}: {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pb-3">
      <label htmlFor={id} className="text-sm font-medium">
        {t('wakeup.form.label')}
      </label>
      <input
        id={id}
        value={value}
        placeholder={placeholder}
        maxLength={60}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 min-w-0 flex-[1_1_8rem] rounded-md border border-input bg-card px-3.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm"
      />
    </div>
  );
}

/** Suara, volume, getar, dan tunda: sudah pas untuk kebanyakan orang, jadi terlipat. */
function SoundFields({
  draft,
  onChange,
}: {
  draft: AlarmDraft;
  onChange: (patch: Partial<AlarmDraft>) => void;
}) {
  const { t } = useTranslation();
  const { wakeAlarm } = usePlatform();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const id = useId();
  // Tombol tunda hanya muncul setelah wajah terlihat (AlarmActivity.kt), jadi percuma tanpa itu.
  const canSnooze = stopMode(draft) !== 'math';
  const soundName = (sound: string) => t(`wakeup.form.sounds.${sound.replace('builtin:', '')}`);
  const snoozeText = (count: number) =>
    count === 0
      ? t('wakeup.form.snoozeOff')
      : t('wakeup.form.snoozeTimes', { count, minutes: draft.snoozeMinutes });

  const listen = async () => {
    const { sound, volumePercent } = draft;
    const played = wakeAlarm.isSupported()
      ? await wakeAlarm.testRing({ seconds: PREVIEW_SECONDS, sound, volumePercent }).then(
          () => true,
          () => false,
        )
      : previewSound(sound, volumePercent, PREVIEW_SECONDS);
    setFailed(!played);
  };

  return (
    <div className="border-t">
      <Fold open={open} controls={id} onToggle={() => setOpen(!open)} className="py-3">
        <span className="block font-medium text-foreground">{t('wakeup.form.more')}</span>
        {open ? null : (
          <span className="mt-1 block">
            {t(canSnooze ? 'wakeup.form.moreSummary' : 'wakeup.form.moreSummaryShort', {
              sound: soundName(draft.sound),
              volume: draft.volumePercent,
              snooze: snoozeText(draft.snoozeMax).toLocaleLowerCase(),
            })}
          </span>
        )}
      </Fold>
      {open ? (
        <div id={id} className="flex flex-col gap-6 pt-3 pb-6">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-end gap-3">
              <SelectField
                className="flex-[1_1_10rem]"
                label={t('wakeup.form.sound')}
                value={draft.sound}
                onChange={(sound) => onChange({ sound })}
              >
                {TONE_SOUNDS.map((sound) => (
                  <option key={sound} value={sound}>
                    {soundName(sound)}
                  </option>
                ))}
              </SelectField>
              <Button type="button" variant="outline" onClick={() => void listen()}>
                <Volume2 aria-hidden="true" strokeWidth={1.75} />
                {t('wakeup.form.listen')}
              </Button>
            </div>
            {failed ? (
              <p role="alert" className="text-sm text-destructive">
                {t('wakeup.form.listenFailed')}
              </p>
            ) : null}
          </div>
          <div className={PAIR}>
            <label className="flex flex-col gap-2 text-sm font-medium">
              {t('wakeup.form.volume', { value: draft.volumePercent })}
              <input
                type="range"
                min={10}
                max={100}
                step={10}
                className="h-11 w-full accent-primary"
                value={draft.volumePercent}
                onChange={(e) => onChange({ volumePercent: Number(e.target.value) })}
              />
            </label>
            <SelectField
              label={t('wakeup.form.ramp')}
              value={String(draft.rampSeconds)}
              onChange={(value) => onChange({ rampSeconds: Number(value) })}
            >
              {withCurrent(RAMP, draft.rampSeconds).map((count) => (
                <option key={count} value={count}>
                  {count === 0
                    ? t('wakeup.form.rampNone')
                    : t('wakeup.form.rampSeconds', { count })}
                </option>
              ))}
            </SelectField>
          </div>
          <div className="flex items-center justify-between gap-4 text-sm font-medium">
            <span>{t('wakeup.form.vibrate')}</span>
            <Switch
              checked={draft.vibrate}
              aria-label={t('wakeup.form.vibrate')}
              onCheckedChange={(vibrate) => onChange({ vibrate })}
            />
          </div>
          {canSnooze ? (
            <div className="flex flex-col gap-2">
              <SelectField
                label={t('wakeup.form.snooze')}
                value={String(draft.snoozeMax)}
                onChange={(value) => onChange({ snoozeMax: Number(value) })}
              >
                {withCurrent(SNOOZE, draft.snoozeMax).map((count) => (
                  <option key={count} value={count}>
                    {snoozeText(count)}
                  </option>
                ))}
              </SelectField>
              {draft.snoozeMax > 0 ? (
                <p className="text-sm text-muted-foreground">{t('wakeup.form.snoozeHint')}</p>
              ) : null}
            </div>
          ) : null}
          <SelectField
            label={t('wakeup.form.maxRing')}
            value={String(draft.maxRingMinutes)}
            onChange={(value) => onChange({ maxRingMinutes: Number(value) })}
          >
            {withCurrent(MAX_RING, draft.maxRingMinutes).map((minutes) => (
              <option key={minutes} value={minutes}>
                {formatMinutes(minutes, t)}
              </option>
            ))}
          </SelectField>
        </div>
      ) : null}
    </div>
  );
}
