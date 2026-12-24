import {
  Badge,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@lazy-breaker/ui';
import { ChevronRight, Ellipsis } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { usePlatform } from '../use-platform';
import { findActiveNavKey, navItems, unavailableBadgeKey } from './nav-items';

/** Lembar "Lainnya" di HP: menu yang tidak dibuka setiap hari. */
export function MoreSheet({
  triggerClassName,
  labelClassName,
}: {
  triggerClassName: string;
  labelClassName: string;
}) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { capabilities } = usePlatform();
  const activeKey = findActiveNavKey(pathname);
  const items = navItems.filter((i) => i.mobile === 'more');

  return (
    <Sheet>
      <SheetTrigger className={triggerClassName}>
        <Ellipsis aria-hidden="true" strokeWidth={1.75} />
        <span className={labelClassName}>{t('nav.more')}</span>
      </SheetTrigger>
      <SheetContent>
        <SheetTitle>{t('nav.moreTitle')}</SheetTitle>
        <SheetDescription className="sr-only">{t('nav.moreDescription')}</SheetDescription>
        <ul className="-mt-2 divide-y">
          {items.map((item) => {
            const Icon = item.icon;
            const badgeKey = unavailableBadgeKey(item, capabilities);
            return (
              <li key={item.key}>
                <SheetClose asChild>
                  <Link
                    to={item.path}
                    aria-current={item.key === activeKey ? 'page' : undefined}
                    className="flex items-center gap-4 rounded-md py-3.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{t(item.labelKey)}</span>
                      <span className="block text-sm text-muted-foreground">
                        {t(`nav.descriptions.${item.key}`)}
                      </span>
                    </span>
                    {badgeKey ? <Badge variant="secondary">{t(badgeKey)}</Badge> : null}
                    <ChevronRight
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground"
                      strokeWidth={1.75}
                    />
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
