import { Button } from '@lazy-breaker/ui';
import {
  AlarmClock,
  CalendarDays,
  Gamepad2,
  ShieldCheck,
  Timer,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { usePlatform } from '@/app/use-platform';
import { useScheduleContext } from '@/features/schedule';
import { StepLayout } from '../components/StepLayout';
import { clearStep } from '../lib/steps';
import { useOnboarding } from '../lib/use-onboarding';

/** Inti aplikasi dalam tiga langkah (About #154): pengguna baru tahu harus mulai dari mana. */
const LOOP: { key: 'plan' | 'work' | 'reward'; icon: LucideIcon }[] = [
  { key: 'plan', icon: CalendarDays },
  { key: 'work', icon: Timer },
  { key: 'reward', icon: Gamepad2 },
];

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
  const sleepDraft = useScheduleContext()?.sleepDraft;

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
      <div className="flex flex-1 flex-col gap-6">
        <ol className="flex flex-col gap-3">
          {LOOP.map(({ key, icon: Icon }, index) => (
            <li key={key} className="flex items-start gap-4 rounded-xl border bg-card p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
              </span>
              <div className="flex flex-col gap-1">
                <p className="font-medium">
                  <span className="sr-only">{index + 1}. </span>
                  {t(`onboarding.done.loop.${key}.title`)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {t(`onboarding.done.loop.${key}.body`)}
                </p>
              </div>
            </li>
          ))}
        </ol>
        {sleepDraft ? (
          <p className="text-sm text-muted-foreground">
            {t('onboarding.done.sleepCreated', {
              sleep: sleepDraft.sleepTime,
              wake: sleepDraft.wakeTime,
            })}
          </p>
        ) : null}
        {guard.isSupported() ? (
          <div className="flex flex-col items-start gap-3">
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
          <div className="flex flex-col items-start gap-3">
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
