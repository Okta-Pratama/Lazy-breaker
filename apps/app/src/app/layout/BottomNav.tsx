import { cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { useGlide } from '@/shared/use-glide';
import { MoreSheet } from './MoreSheet';
import { findActiveNavKey, navItems } from './nav-items';

const itemClass =
  'relative flex min-h-[52px] w-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-full text-xs leading-[1.3] font-medium text-muted-foreground outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&_svg]:size-[22px] [&_svg]:shrink-0';
const activeClass = 'font-semibold text-foreground';

/**
 * Lebar dasar yang sama membuat kolomnya rata. Tulisan yang dibesarkan pengguna boleh memakai ruang
 * kosong tetangganya, dan baru dipotong bila seluruh menu sudah penuh.
 */
const labelClass = 'max-w-full min-w-[15vw] truncate px-0.5 text-center';
const cellClass = 'min-w-0 flex-auto';

/**
 * Menu bawah <640px: 4 item utama + "Lainnya" (09 §3), melayang sebagai satu kapsul charcoal. Nama
 * menunya selalu tertulis; yang aktif ditandai kapsul lebih terang yang meluncur ke tempatnya.
 */
export function BottomNav() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const activeKey = findActiveNavKey(pathname);
  const primary = navItems.filter((i) => i.mobile === 'primary');
  const moreActive = navItems.some((i) => i.mobile === 'more' && i.key === activeKey);
  const glide = useGlide<HTMLDivElement>(moreActive ? 'more' : activeKey);

  return (
    <nav
      aria-label={t('nav.main')}
      // Isi halaman memudar di celah samping dan bawahnya saja. Di atas kapsul tetap jernih, supaya
      // panel charcoal yang lewat tidak tampak berkabut.
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 bg-linear-to-t from-background from-45% to-transparent to-95% px-3 pb-[calc(0.625rem+env(safe-area-inset-bottom))] sm:hidden"
    >
      <div
        ref={glide}
        className="ink-panel group/glide pointer-events-auto relative rounded-[32px] p-1.5 shadow-[0_8px_24px_rgb(0_0_0/0.18)]"
      >
        <span
          aria-hidden="true"
          className="absolute inset-y-1.5 left-0 w-(--glide-w) translate-x-(--glide-x) rounded-[26px] bg-foreground/16 opacity-0 duration-350 ease-out group-data-glide-ready/glide:transition-[translate,width,opacity] group-data-glide-shown/glide:opacity-100"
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
                  <span className={labelClass}>{t(item.labelKey)}</span>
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
