import { TextField } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useProfile, useRepository } from '@/app/data/hooks';
import { currentLocalDay, sleepEventFields } from '@/features/schedule';
import { useFormField } from '@/shared/use-form-field';
import { StepLayout } from '../components/StepLayout';
import { sleepMinutes } from '../lib/steps';
import { useOnboarding } from '../lib/use-onboarding';

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Langkah 4: jam tidur & bangun. Langsung menjadi jadwal tidur harian (About #154); kembali ke
 * langkah ini lalu mengubah jam memperbarui jadwal yang sama, tidak membuat jadwal kedua.
 */
export function Component() {
  const { t } = useTranslation();
  const onboarding = useOnboarding();
  const profile = useProfile();
  const events = useRepository('events');
  const timeRule = (v: string) => (TIME_RE.test(v) ? null : t('onboarding.schedule.invalidTime'));
  const sleep = useFormField(timeRule, '22:30');
  const wake = useFormField(timeRule, '05:30');
  const [busy, setBusy] = useState(false);

  const minutes = sleep.valid && wake.valid ? sleepMinutes(sleep.value, wake.value) : null;
  const tooShortOrLong = minutes !== null && (minutes < 180 || minutes > 720);

  async function next() {
    sleep.touch();
    wake.touch();
    if (minutes === null || tooShortOrLong) return;
    setBusy(true);
    await onboarding.mergeSettings('schedule', { sleep: { targetMinutes: minutes } });
    const sleepEventId = await saveSleepEvent();
    await onboarding.mergeSettings('ui', {
      onboardingDraft: { sleepTime: sleep.value, wakeTime: wake.value, sleepEventId },
    });
    await onboarding.goTo('target');
  }

  async function saveSleepEvent(): Promise<string | null> {
    if (!events || !profile) return null;
    const timeZone = profile.timezone;
    const fields = sleepEventFields({
      sleepTime: sleep.value,
      wakeTime: wake.value,
      today: currentLocalDay(new Date(), timeZone, profile.day_start_time),
      timeZone,
      title: t('schedule.categories.tidur'),
    });
    const previous = await onboarding.sleepEventId();
    if (previous && (await events.get(previous))) {
      await events.update(previous, {
        start_time: fields.start_time,
        duration_minutes: fields.duration_minutes,
      });
      return previous;
    }
    return (await events.create(fields)).id;
  }

  return (
    <StepLayout
      step="schedule"
      title={t('onboarding.schedule.title')}
      description={t('onboarding.schedule.description')}
      onNext={() => void next()}
      busy={busy}
    >
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label={t('onboarding.schedule.sleep')}
          type="time"
          error={sleep.error}
          {...sleep.inputProps}
        />
        <TextField
          label={t('onboarding.schedule.wake')}
          type="time"
          error={wake.error}
          {...wake.inputProps}
        />
      </div>
      {minutes !== null ? (
        <p
          className={tooShortOrLong ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}
          aria-live="polite"
        >
          {tooShortOrLong
            ? t('onboarding.schedule.outOfRange')
            : t('onboarding.schedule.duration', {
                hours: Math.floor(minutes / 60),
                minutes: minutes % 60,
              })}
        </p>
      ) : null}
    </StepLayout>
  );
}
