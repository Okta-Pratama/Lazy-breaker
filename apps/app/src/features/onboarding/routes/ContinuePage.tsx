import { useEffect, useState } from 'react';
import { Navigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { currentStep, type OnboardingStep } from '../lib/steps';

/** Lanjutkan dari langkah terakhir yang belum selesai. */
export function Component() {
  const { db } = useData();
  const [step, setStep] = useState<OnboardingStep | null>(null);
  useEffect(() => {
    void currentStep(db).then(setStep);
  }, [db]);
  return step ? <Navigate to={`/onboarding/${step}`} replace /> : null;
}
