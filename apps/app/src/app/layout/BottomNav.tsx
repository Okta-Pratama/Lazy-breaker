import { cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { MoreSheet } from './MoreSheet';
import { findActiveNavKey, navItems } from './nav-items';

const itemClass =
  'relative flex min-h-[75px] w-full min-w-0 flex-col items-center justify-center gap-1 rounded-md text-[12.5px] leading-[1.3] text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&_svg]:size-[22px] [&_svg]:shrink-0';
/** Aktif: tulisan tebal dan garis biru di tepi atas (gaya-desain: tanpa kotak charcoal). */
const activeClass =
  'font-bold text-foreground before:absolute before:-top-px before:h-[3px] before:w-7 before:rounded-b-xs before:bg-sky';

/**
 * Lebar dasar yang sama membuat kolomnya rata. Tulisan yang dibesarkan pengguna boleh memakai ruang
 * kosong tetangganya, dan baru dipotong bila seluruh menu sudah penuh.
 */
const labelClass = 'max-w-full min-w-[16.5vw] truncate text-center';
const cellClass = 'min-w-0 flex-auto';

/** Bottom nav <640px: 4 item utama + "Lainnya" (09 §3). */
export function BottomNav() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const activeKey = findActiveNavKey(pathname);
  const primary = navItems.filter((i) => i.mobile === 'primary');
  const moreActive = navItems.some((i) => i.mobile === 'more' && i.key === activeKey);

  return (
    <nav
      aria-label={t('nav.main')}
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background pb-[env(safe-area-inset-bottom)] sm:hidden"
    >
      <ul className="flex">
        {primary.map((item) => {
          const active = item.key === activeKey;
          const Icon = item.icon;
          return (
            <li key={item.key} className={cellClass}>
              <Link
                to={item.path}
                aria-current={active ? 'page' : undefined}
                className={cn(itemClass, active && activeClass)}
              >
                <Icon aria-hidden="true" strokeWidth={1.75} />
                <span className={labelClass}>{t(item.labelKey)}</span>
              </Link>
            </li>
          );
        })}
        <li className={cellClass}>
          <MoreSheet
            triggerClassName={cn(itemClass, moreActive && activeClass)}
            labelClassName={labelClass}
          />
        </li>
      </ul>
    </nav>
  );
}
