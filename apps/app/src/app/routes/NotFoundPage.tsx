import { Button, EmptyState } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { SignpostPicture } from '@/shared/pictures/SignpostPicture';

export function Component() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center">
      <div className="w-52 border-b-[3px] border-art-leaf *:w-full">
        <SignpostPicture />
      </div>
      <EmptyState
        className="pt-6"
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
