import { Badge, Button, cn, Tooltip, TooltipContent, TooltipTrigger } from '@lazy-breaker/ui';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { useMediaQuery } from '@/shared/use-media-query';
import { usePlatform } from '../use-platform';
import { useUiStore } from '../stores/ui-store';
import { findActiveNavKey, navItems, unavailableBadgeKey } from './nav-items';

/** Sidebar ≥640px: ciut (ikon saja) di 640–1024, penuh di >1024 kecuali diciutkan (09 §10). */
export function Sidebar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { kind, capabilities } = usePlatform();
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const expanded = isDesktop && !collapsed;
  const activeKey = findActiveNavKey(pathname);

  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col border-r bg-sidebar transition-[width] duration-200 ease-out sm:flex',
        expanded ? 'w-60' : 'w-[72px]',
      )}
    >
      <div className={cn('flex h-14 items-center gap-2 px-4', !expanded && 'justify-center px-0')}>
        <img src="/favicon.svg" alt="" className="size-7" />
        {expanded ? <span className="font-bold">{t('app.name')}</span> : null}
      </div>

      <nav aria-label={t('nav.main')} className="flex-1 overflow-y-auto px-3 py-2">
        <ul className="flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const label = t(item.labelKey);
            const badgeKey = unavailableBadgeKey(item, kind, capabilities);
            const active = item.key === activeKey;
            const link = (
              <Link
                to={item.path}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium text-muted-foreground outline-none transition-colors duration-150 hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
                  active &&
                    'bg-accent text-accent-foreground hover:bg-accent hover:text-accent-foreground',
                  !expanded && 'justify-center px-0',
                )}
              >
                <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
                <span className={cn('flex-1 truncate', !expanded && 'sr-only')}>{label}</span>
                {badgeKey ? (
                  <Badge variant="secondary" className={cn(!expanded && 'sr-only')}>
                    {t(badgeKey)}
                  </Badge>
                ) : null}
              </Link>
            );
            return (
              <li key={item.key}>
                {expanded ? (
                  link
                ) : (
                  <Tooltip>
                    <TooltipTrigger asChild>{link}</TooltipTrigger>
                    <TooltipContent side="right">{label}</TooltipContent>
                  </Tooltip>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      {isDesktop ? (
        <div className={cn('border-t p-3', !expanded && 'flex justify-center')}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleSidebar}
                aria-label={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
              >
                {collapsed ? (
                  <PanelLeftOpen aria-hidden="true" strokeWidth={1.75} />
                ) : (
                  <PanelLeftClose aria-hidden="true" strokeWidth={1.75} />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              {collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
            </TooltipContent>
          </Tooltip>
        </div>
      ) : null}
    </aside>
  );
}
