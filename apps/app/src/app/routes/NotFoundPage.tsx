import { Button, EmptyState } from '@lazy-breaker/ui';
import { Compass } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export function Component() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-[60dvh] items-center justify-center">
      <EmptyState
        icon={Compass}
        title={t('notFound.title')}
        description={t('notFound.description')}
      >
        <Button asChild>
          <Link to="/">{t('notFound.action')}</Link>
        </Button>
      </EmptyState>
    </div>
  );
}
