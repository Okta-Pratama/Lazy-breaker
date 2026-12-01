import { CircleCheck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { StepLayout } from '../components/StepLayout';
import { clearStep } from '../lib/steps';
import { useOnboarding } from '../lib/use-onboarding';

/** Langkah 8 (09 §5): selesai → Hari Ini. Langkah Guard & Wake Up ditambahkan di Fase 6/8. */
export function Component() {
  const { t } = useTranslation();
  const { db } = useData();
  const onboarding = useOnboarding();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function finish() {
    setBusy(true);
    await onboarding.updateProfile({ onboarding_completed: true });
    await clearStep(db);
    void navigate('/', { replace: true });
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
      <div className="flex flex-1 items-center justify-center">
        <CircleCheck aria-hidden="true" className="size-16 text-success" strokeWidth={1.5} />
      </div>
    </StepLayout>
  );
}
