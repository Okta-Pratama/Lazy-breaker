import { Skeleton } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { Page } from '@/shared/Page';
import { RulesEditor } from '../components/RulesEditor';
import { useFinance } from '../lib/use-finance';

export function Component() {
  const { t } = useTranslation();
  const state = useFinance();
  if (state && !state.settings.enabled) return <Navigate to="/finance" replace />;
  return (
    <Page
      title={t('finance.rules.title')}
      description={t('finance.rules.description')}
      backTo="/finance"
    >
      {state ? (
        <RulesEditor pockets={state.activePockets} goals={state.goals.map((g) => g.goal)} />
      ) : (
        <Skeleton className="h-40 w-full" />
      )}
    </Page>
  );
}
