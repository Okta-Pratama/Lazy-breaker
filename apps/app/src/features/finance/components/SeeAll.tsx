import { Button } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { BackState } from '@/shared/use-back-to';

const BACK: BackState = { back: '/finance' };

/** Tautan di kanan judul bagian; kembalinya ke halaman Keuangan. */
export function SeeAll({ to }: { to: string }) {
  const { t } = useTranslation();
  return (
    <Button asChild variant="link" size="link" className="px-0 font-normal text-muted-foreground">
      <Link to={to} state={BACK}>
        {t('finance.history.all')}
      </Link>
    </Button>
  );
}
