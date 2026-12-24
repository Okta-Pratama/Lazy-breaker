import { Button, cn, Tooltip, TooltipContent, TooltipTrigger } from '@lazy-breaker/ui';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { Logo } from '@/shared/Logo';
import { useMediaQuery } from '@/shared/use-media-query';
import { usePlatform } from '../use-platform';
import { useUiStore } from '../stores/ui-store';
import { findActiveNavKey, navItems, unavailableBadgeKey, type NavItem } from './nav-items';

/** Awal kelompok: alat pendukung dan Pengaturan dipisah jarak dari menu harian. */
const GROUP_STARTS: readonly string[] = ['guard', 'settings'];
const TOP_KEY = 'search';
const SIDEBAR_ITEMS = [
  ...navItems.filter((item) => item.key === TOP_KEY),
  ...navItems.filter((item) => item.key !== TOP_KEY),
];

/**
 * Sidebar ≥640px: ciut di 640–1024, penuh di >1024 kecuali diciutkan (09 §10). Saat ciut, nama
 * menu tetap tampil kecil di bawah ikon (About #154): di tablet tidak ada hover untuk tooltip.
 */
export function Sidebar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const expanded = isDesktop && !collapsed;
  const activeKey = findActiveNavKey(pathname);

  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col border-r bg-sidebar transition-[width] duration-200 ease-out sm:flex',
        expanded ? 'w-[236px]' : 'w-[88px]',
      )}
    >
      <div className={cn('flex shrink-0 pt-6 pb-6', expanded ? 'pl-[26px]' : 'justify-center')}>
        {expanded ? <Logo className="h-[26px]" /> : <Logo variant="mark" className="h-8" />}
      </div>

      <nav
        aria-label={t('nav.main')}
        className={cn('scroll-shadow flex-1 overflow-y-auto pb-4', expanded ? 'px-4' : 'px-1.5')}
      >
        <ul>
          {SIDEBAR_ITEMS.map((item) => (
            <li key={item.key} className={cn(GROUP_STARTS.includes(item.key) && 'mt-4')}>
              <SidebarLink item={item} active={item.key === activeKey} expanded={expanded} />
            </li>
          ))}
        </ul>
      </nav>

      {isDesktop ? (
        <div className={cn('flex shrink-0 px-4 py-2', !expanded && 'justify-center')}>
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

function SidebarLink({
  item,
  active,
  expanded,
}: {
  item: NavItem;
  active: boolean;
  expanded: boolean;
}) {
  const { t } = useTranslation();
  const { capabilities } = usePlatform();
  const Icon = item.icon;
  const badgeKey = unavailableBadgeKey(item, capabilities);
  return (
    <Link
      to={item.path}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'relative flex min-h-[42px] items-center gap-3 rounded-md px-3.5 text-[15px] text-muted-foreground outline-none transition-colors duration-150 hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
        !expanded && 'min-h-14 flex-col justify-center gap-1 px-0.5 py-2',
        // Aktif: abu lembut, tulisan tebal, dan garis biru di tepi kiri.
        active &&
          'bg-accent font-bold text-accent-foreground before:absolute before:left-0 before:h-5 before:w-[3px] before:rounded-full before:bg-sky',
      )}
    >
      <Icon aria-hidden="true" className="size-[19px] shrink-0" strokeWidth={1.75} />
      <span
        className={cn(expanded ? 'flex-1 truncate' : 'w-full text-center text-xs leading-tight')}
      >
        {t(item.labelKey)}
      </span>
      {/* Keterangan "Aplikasi/Android" cukup untuk pembaca layar; halamannya sendiri menjelaskan. */}
      {badgeKey ? <span className="sr-only">({t(badgeKey)})</span> : null}
    </Link>
  );
}
