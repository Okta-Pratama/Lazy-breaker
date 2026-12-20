import { Button } from '@lazy-breaker/ui';
import { AlarmClock, CircleCheck, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { usePlatform } from '@/app/use-platform';
import { StepLayout } from '../components/StepLayout';
import { clearStep } from '../lib/steps';
import { useOnboarding } from '../lib/use-onboarding';

/**
 * Langkah 8 (09 §5): selesai → Hari Ini. Di Android, langkah 6 (Lazy Guard, boleh dilewati) dibuka
 * dari sini: alur izinnya sendiri ada di `/guard/setup`. Langkah 7 (Wake Up, Android) juga dari sini
 * ke penjelasan izin alarm `/wakeup/setup`.
 */
export function Component() {
  const { t } = useTranslation();
  const { db } = useData();
  const onboarding = useOnboarding();
  const navigate = useNavigate();
  const { guard, wakeAlarm } = usePlatform();
  const [busy, setBusy] = useState(false);

  async function finish(to = '/') {
    setBusy(true);
    // Tujuan dititipkan dulu; StepsGate yang mengalihkan begitu profil selesai (tanpa balapan).
    await navigate('.', { replace: true, state: { exitTo: to } });
    await onboarding.updateProfile({ onboarding_completed: true });
    await clearStep(db);
  }

  return (
    <StepLayout
      step="done"
      title={t('onboarding.done.title')}
      description={t('onboarding.done.description')}
      onNext={() => void finish()}
      nextLabel={t('onboarding.done.submit')}
      busy={busy}
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-6">
        <CircleCheck aria-hidden="true" className="size-16 text-success" strokeWidth={1.5} />
        {guard.isSupported() ? (
          <div className="flex max-w-sm flex-col items-center gap-3 text-center">
            <p className="text-sm text-muted-foreground">{t('onboarding.done.guardHint')}</p>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void finish('/guard/setup')}
            >
              <ShieldCheck aria-hidden="true" />
              {t('onboarding.done.guard')}
            </Button>
          </div>
        ) : null}
        {wakeAlarm.isSupported() ? (
          <div className="flex max-w-sm flex-col items-center gap-3 text-center">
            <p className="text-sm text-muted-foreground">{t('onboarding.done.wakeHint')}</p>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void finish('/wakeup/setup')}
            >
              <AlarmClock aria-hidden="true" />
              {t('onboarding.done.wake')}
            </Button>
          </div>
        ) : null}
      </div>
    </StepLayout>
  );
}
