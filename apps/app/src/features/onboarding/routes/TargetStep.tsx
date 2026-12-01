import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { StepLayout } from '../components/StepLayout';
import { useOnboarding } from '../lib/use-onboarding';

type Target = '60' | '120' | '180' | '240';

/** Langkah 5: target produktif harian (default 3 jam, 02-database §5). */
export function Component() {
  const { t } = useTranslation();
  const onboarding = useOnboarding();
  const [target, setTarget] = useState<Target>('180');
  const [busy, setBusy] = useState(false);
  const options = (['60', '120', '180', '240'] as const).map((value) => ({
    value,
    label: t('onboarding.target.hours', { count: Number(value) / 60 }),
  }));

  async function next() {
    setBusy(true);
    await onboarding.mergeSettings('productivity', { dailyTargetMinutes: Number(target) });
    await onboarding.goTo('done');
  }

  return (
    <StepLayout
      step="target"
      title={t('onboarding.target.title')}
      description={t('onboarding.target.description')}
      onNext={() => void next()}
      busy={busy}
    >
      <ChoiceGroup
        name="daily-target"
        legend={t('onboarding.target.legend')}
        options={options}
        value={target}
        onChange={setTarget}
      />
    </StepLayout>
  );
}
