import { Skeleton } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Navigate, useSearchParams } from 'react-router';
import { Page } from '@/shared/Page';
import { useBackTo } from '@/shared/use-back-to';
import { SplitPicture } from '@/shared/pictures/SplitPicture';
import { SharingForm } from '../components/SharingForm';
import { useFinance } from '../lib/use-finance';

/** Pembagian uang (12 §3): berapa bagian tiap pos dari uang yang masuk. */
export function Component() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const state = useFinance();
  const backTo = useBackTo('/finance');
  if (state && !state.settings.enabled) return <Navigate to="/finance" replace />;
  return (
    <Page
      picture={<SplitPicture />}
      title={t('finance.rules.title')}
      description={t('finance.rules.description')}
      backTo={backTo}
    >
      {state ? (
        <SharingForm state={state} initialPocket={params.get('pocket')} backTo={backTo} />
      ) : (
        <Skeleton className="h-40 w-full" />
      )}
    </Page>
  );
}
