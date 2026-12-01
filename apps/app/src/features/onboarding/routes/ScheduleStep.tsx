import { TextField } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useFormField } from '@/shared/use-form-field';
import { StepLayout } from '../components/StepLayout';
import { sleepMinutes } from '../lib/steps';
import { useOnboarding } from '../lib/use-onboarding';

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Langkah 4: jadwal dasar (jam tidur & bangun). Event `sleep` sungguhan dibuat di Fase 3
 * dari draf ini; target tidur langsung dipakai di pengaturan.
 */
export function Component() {
  const { t } = useTranslation();
  const onboarding = useOnboarding();
  const timeRule = (v: string) => (TIME_RE.test(v) ? null : t('onboarding.schedule.invalidTime'));
  const sleep = useFormField(timeRule, '22:30');
  const wake = useFormField(timeRule, '05:00');
  const [busy, setBusy] = useState(false);

  const minutes = sleep.valid && wake.valid ? sleepMinutes(sleep.value, wake.value) : null;
  const tooShortOrLong = minutes !== null && (minutes < 180 || minutes > 720);

  async function next() {
    sleep.touch();
    wake.touch();
    if (minutes === null || tooShortOrLong) return;
    setBusy(true);
    await onboarding.mergeSettings('schedule', { sleep: { targetMinutes: minutes } });
    await onboarding.mergeSettings('ui', {
      onboardingDraft: { sleepTime: sleep.value, wakeTime: wake.value },
    });
    await onboarding.goTo('target');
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
