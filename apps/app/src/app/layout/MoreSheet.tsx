import {
  Badge,
  cn,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@lazy-breaker/ui';
import { Ellipsis } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { usePlatform } from '../use-platform';
import { NavIcon } from './NavIcon';
import { findActiveNavKey, navItems, unavailableBadgeKey } from './nav-items';

/** Sheet "Lainnya" di HP: Workspace, Lazy Guard, Wake Up, Statistik, Coach, Pengaturan. */
export function MoreSheet({
  triggerClassName,
  active,
}: {
  triggerClassName: string;
  active: boolean;
}) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { capabilities } = usePlatform();
  const activeKey = findActiveNavKey(pathname);
  const items = navItems.filter((i) => i.mobile === 'more');

  return (
    <Sheet>
      <SheetTrigger className={triggerClassName}>
        <NavIcon icon={Ellipsis} active={active} />
        <span>{t('nav.more')}</span>
      </SheetTrigger>
      <SheetContent side="bottom">
        <SheetTitle>{t('nav.moreTitle')}</SheetTitle>
        <SheetDescription className="sr-only">{t('nav.moreDescription')}</SheetDescription>
        <ul className="grid grid-cols-3 gap-2 py-2">
          {items.map((item) => {
            const Icon = item.icon;
            const badgeKey = unavailableBadgeKey(item, capabilities);
            const active = item.key === activeKey;
            return (
              <li key={item.key}>
                <SheetClose asChild>
                  <Link
                    to={item.path}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex min-h-20 flex-col items-center justify-center gap-1 rounded-lg border p-2 text-center text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      active && 'border-primary bg-accent text-accent-foreground',
                    )}
                  >
                    <Icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
                    <span>{t(item.labelKey)}</span>
                    {badgeKey ? <Badge variant="secondary">{t(badgeKey)}</Badge> : null}
                  </Link>
                </SheetClose>
              </li>
            );
          })}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
