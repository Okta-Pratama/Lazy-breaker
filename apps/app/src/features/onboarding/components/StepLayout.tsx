import { Button } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { SplitLayout } from '@/shared/SplitLayout';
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
    <SplitLayout className="min-h-dvh lg:min-h-[min(720px,100dvh)] lg:py-12">
      <p className="text-[13px] font-semibold text-muted-foreground">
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
      <h1 className="mt-8 text-[28px] font-bold leading-tight tracking-tight">{title}</h1>
      {description ? (
        <p className="mt-1.5 text-[15px] text-muted-foreground">{description}</p>
      ) : null}
      <form
        noValidate
        className="mt-8 flex flex-1 flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          onNext();
        }}
      >
        {children}
        <Button type="submit" size="lg" className="mt-auto lg:mt-4" disabled={busy}>
          {nextLabel ?? t('onboarding.next')}
        </Button>
      </form>
    </SplitLayout>
  );
}
