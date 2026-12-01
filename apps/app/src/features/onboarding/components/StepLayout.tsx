import { Button } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { onboardingSteps, stepNumber, type OnboardingStep } from '../lib/steps';

/** Kerangka satu langkah onboarding: progres, judul, isi, dan tombol Lanjut. */
export function StepLayout({
  step,
  title,
  description,
  children,
  onNext,
  nextLabel,
  busy = false,
}: {
  step: OnboardingStep;
  title: string;
  description?: string;
  children: ReactNode;
  onNext: () => void;
  nextLabel?: string;
  busy?: boolean;
}) {
  const { t } = useTranslation();
  const n = stepNumber(step);
  const total = onboardingSteps.length;
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 py-8 pt-[max(2rem,env(safe-area-inset-top))]">
      <p className="text-xs font-semibold text-muted-foreground">
        {t('onboarding.progress', { n, total })}
      </p>
      <div
        className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={n}
        aria-label={t('onboarding.progress', { n, total })}
      >
        <div className="h-full bg-primary" style={{ width: `${String((n / total) * 100)}%` }} />
      </div>
      <h1 className="mt-6 text-2xl font-bold tracking-tight">{title}</h1>
      {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      <form
        noValidate
        className="mt-6 flex flex-1 flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          onNext();
        }}
      >
        {children}
        <Button type="submit" className="mt-auto" disabled={busy}>
          {nextLabel ?? t('onboarding.next')}
        </Button>
      </form>
    </div>
  );
}
