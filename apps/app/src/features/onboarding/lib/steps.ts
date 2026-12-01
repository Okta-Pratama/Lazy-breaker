import type { LazyBreakerDb } from '@lazy-breaker/db';

/** Langkah setelah akun dibuat (09-ui-ux §5 langkah 3–5 + selesai). Guard & Wake Up di Fase 6/8. */
export const onboardingSteps = ['timezone', 'schedule', 'target', 'done'] as const;
export type OnboardingStep = (typeof onboardingSteps)[number];

const STEP_KEY = 'onboarding.step';

function isStep(value: unknown): value is OnboardingStep {
  return typeof value === 'string' && (onboardingSteps as readonly string[]).includes(value);
}

/** Langkah terakhir yang belum selesai; disimpan lokal supaya bisa dilanjutkan setelah app ditutup. */
export async function currentStep(db: LazyBreakerDb): Promise<OnboardingStep> {
  const saved = (await db.kv.get(STEP_KEY))?.value;
  return isStep(saved) ? saved : 'timezone';
}

export async function saveStep(db: LazyBreakerDb, step: OnboardingStep): Promise<void> {
  await db.kv.put({ key: STEP_KEY, value: step });
}

export async function clearStep(db: LazyBreakerDb): Promise<void> {
  await db.kv.delete(STEP_KEY);
}

export function stepNumber(step: OnboardingStep): number {
  return onboardingSteps.indexOf(step) + 1;
}

/** Lama tidur dalam menit dari jam tidur ke jam bangun (melewati tengah malam). */
export function sleepMinutes(sleepTime: string, wakeTime: string): number {
  const toMin = (hhmm: string) => {
    const [h = 0, m = 0] = hhmm.split(':').map(Number);
    return h * 60 + m;
  };
  return (toMin(wakeTime) - toMin(sleepTime) + 1440) % 1440;
}
