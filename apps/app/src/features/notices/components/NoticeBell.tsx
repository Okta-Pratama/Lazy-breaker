import { Button } from '@lazy-breaker/ui';
import { Bell } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useUnreadCount } from '../lib/use-notices';
import { NoticeBadge } from './NoticeBadge';

/** Lonceng di kepala Hari Ini, hanya di HP: di layar lebih lebar ia ada di sidebar. */
export function NoticeBell() {
  const { t } = useTranslation();
  const count = useUnreadCount();
  return (
    <Button asChild variant="ghost" size="icon" className="sm:hidden">
      <Link
        to="/notices"
        aria-label={count > 0 ? t('notices.unreadCount', { count }) : t('notices.title')}
      >
        <span className="relative">
          <Bell aria-hidden="true" className="size-5" strokeWidth={1.75} />
          <NoticeBadge count={count} />
        </span>
      </Link>
    </Button>
  );
}
