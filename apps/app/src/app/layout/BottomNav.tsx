import { cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { useGlide } from '@/shared/use-glide';
import { MoreSheet } from './MoreSheet';
import { activeTeamId, findActiveNavKey, navItems } from './nav-items';

const itemClass =
  'relative flex min-h-[52px] w-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-md text-[min(0.75rem,3.9vw)] leading-[1.3] font-medium text-muted-foreground outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&_svg]:size-[22px] [&_svg]:shrink-0';
const activeClass = 'font-medium text-foreground';

/**
 * Lebar dasar yang sama membuat kolomnya rata. Tulisan yang dibesarkan pengguna boleh memakai ruang
 * kosong tetangganya, dan berhenti membesar (`3.9vw`) saat seluruh menu sudah penuh.
 */
const labelClass = 'max-w-full min-w-[15vw] truncate px-0.5 text-center';
const cellClass = 'min-w-0 flex-auto';

/**
 * Menu bawah <640px: 4 item utama + "Lainnya" (09 §3), menempel di tepi
 * bawah. Nama menunya selalu tertulis; penanda yang aktif meluncur ke tempatnya, sama seperti di
 * sidebar dan tab.
 */
export function BottomNav() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const activeKey = findActiveNavKey(pathname);
  const primary = navItems.filter((i) => i.mobile === 'primary');
  const moreActive =
    activeTeamId(pathname) !== null ||
    navItems.some((i) => i.mobile === 'more' && i.key === activeKey);
  const glide = useGlide<HTMLDivElement>(moreActive ? 'more' : activeKey);

  return (
    <nav
      aria-label={t('nav.main')}
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background px-2 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] group-has-data-save-bar/shell:hidden sm:hidden"
    >
      <div ref={glide} className="group/glide relative">
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-(--glide-w) translate-x-(--glide-x) rounded-md bg-secondary opacity-0 duration-350 ease-out group-data-glide-ready/glide:transition-[translate,width,opacity] group-data-glide-shown/glide:opacity-100"
        />
        <ul className="flex">
          {primary.map((item) => {
            const active = item.key === activeKey;
            const Icon = item.icon;
            return (
              <li
                key={item.key}
                className={cellClass}
                data-glide-item
                data-glide={active ? '' : undefined}
              >
                <Link
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={cn(itemClass, active && activeClass)}
                >
                  <Icon aria-hidden="true" strokeWidth={1.75} />
                  <span className={labelClass}>{t(item.shortLabelKey ?? item.labelKey)}</span>
                </Link>
              </li>
            );
          })}
          <li className={cellClass} data-glide-item data-glide={moreActive ? '' : undefined}>
            <MoreSheet
              triggerClassName={cn(itemClass, moreActive && activeClass)}
              labelClassName={labelClass}
            />
          </li>
        </ul>
      </div>
    </nav>
  );
}
