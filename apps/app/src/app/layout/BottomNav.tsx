import { cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { MoreSheet } from './MoreSheet';
import { NavIcon } from './NavIcon';
import { findMobileActiveKey, navItems } from './nav-items';

const itemClass =
  'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-md text-[11px] font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring';

/** Bottom nav <640px: 4 item utama + "Lainnya" (09 §3). */
export function BottomNav() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const activeKey = findMobileActiveKey(pathname);
  const primary = navItems.filter((i) => i.mobile === 'primary');
  const moreActive = navItems.some((i) => i.mobile === 'more' && i.key === activeKey);

  return (
    <nav
      aria-label={t('nav.main')}
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm sm:hidden"
    >
      <ul className="flex px-1">
        {primary.map((item) => {
          const active = item.key === activeKey;
          return (
            <li key={item.key} className="flex flex-1">
              <Link
                to={item.path}
                aria-current={active ? 'page' : undefined}
                className={cn(itemClass, active && 'font-semibold text-foreground')}
              >
                <NavIcon icon={item.icon} active={active} />
                <span className="max-w-full truncate px-1">{t(item.labelKey)}</span>
              </Link>
            </li>
          );
        })}
        <li className="flex flex-1">
          <MoreSheet
            active={moreActive}
            triggerClassName={cn(itemClass, moreActive && 'font-semibold text-foreground')}
          />
        </li>
      </ul>
    </nav>
  );
}
