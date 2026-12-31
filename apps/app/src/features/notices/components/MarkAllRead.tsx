import { Button } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { markAllNoticesRead } from '@/app/data/notices';
import { useUnreadCount } from '../lib/use-notices';

/** Hanya tampil bila ada yang perlu ditandai. */
export function MarkAllRead() {
  const { t } = useTranslation();
  const { db } = useData();
  const count = useUnreadCount();
  if (count === 0) return null;
  return (
    <Button
      variant="link"
      size="link"
      className="text-sky"
      onClick={() => {
        markAllNoticesRead(db, new Date()).catch((error: unknown) =>
          console.warn('Tanda dibaca gagal disimpan', error),
        );
      }}
    >
      {t('notices.markAll')}
    </Button>
  );
}
