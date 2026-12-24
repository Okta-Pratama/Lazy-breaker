import type { Capabilities } from '@lazy-breaker/platform';
import {
  AlarmClock,
  BookOpen,
  CalendarDays,
  ChartColumn,
  House,
  Search,
  Settings,
  Target,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { isAndroidOnly } from '@/shared/is-android-only';

export interface NavItem {
  key: string;
  path: string;
  /** Alamat lain yang termasuk menu ini, supaya penandanya tetap menyala di sana. */
  alsoAt?: readonly string[];
  icon: LucideIcon;
  /** Kunci i18n untuk label. */
  labelKey: string;
  /** Nama pendek untuk menu bawah HP, bila yang lengkap tidak muat. */
  shortLabelKey?: string;
  /** `primary` tampil di bottom nav; `more` masuk ke sheet "Lainnya". */
  mobile: 'primary' | 'more';
  /** Kemampuan perangkat yang dibutuhkan; jika tidak ada, item diberi badge "Aplikasi". */
  requires?: keyof Capabilities;
}

/** Sumber tunggal navigasi, urut sesuai sidebar di 09 §3. */
export const navItems: readonly NavItem[] = [
  { key: 'today', path: '/', icon: House, labelKey: 'nav.today', mobile: 'primary' },
  {
    key: 'schedule',
    path: '/schedule',
    icon: CalendarDays,
    labelKey: 'nav.schedule',
    mobile: 'primary',
  },
  // Satu menu untuk timer, papan tugas, papan tulis, dan ruang tim (About #166).
  {
    key: 'focus',
    path: '/focus',
    alsoAt: ['/workspace', '/spaces', '/invite'],
    icon: Target,
    labelKey: 'nav.focus',
    mobile: 'primary',
  },
  // Sejak Fase 5D (09 §3): Keuangan di bottom nav, Buku pindah ke Lainnya.
  {
    key: 'finance',
    path: '/finance',
    icon: Wallet,
    labelKey: 'nav.finance',
    mobile: 'primary',
  },
  { key: 'books', path: '/books', icon: BookOpen, labelKey: 'nav.books', mobile: 'more' },
  // Kunci aplikasi, alarm, dan senyap otomatis dalam satu halaman (About #167).
  {
    key: 'guard',
    path: '/guard',
    alsoAt: ['/wakeup'],
    icon: AlarmClock,
    labelKey: 'nav.guard',
    shortLabelKey: 'nav.guardShort',
    mobile: 'more',
    requires: 'appGuard',
  },
  // Statistik dan AI Coach jadi satu (About #168): saran mingguan tampil di atas angkanya.
  {
    key: 'stats',
    path: '/focus/stats',
    alsoAt: ['/coach'],
    icon: ChartColumn,
    labelKey: 'nav.stats',
    mobile: 'more',
  },
  // Di sidebar tampil paling atas (Sidebar.tsx), di HP ada di Lainnya.
  { key: 'search', path: '/search', icon: Search, labelKey: 'nav.search', mobile: 'more' },
  { key: 'settings', path: '/settings', icon: Settings, labelKey: 'nav.settings', mobile: 'more' },
];

function matches(path: string, pathname: string): boolean {
  if (path === '/') return pathname === '/';
  return pathname === path || pathname.startsWith(`${path}/`);
}

/**
 * Kunci i18n badge untuk item yang tidak didukung platform ini, atau `undefined` jika didukung.
 * Badge menyebut di mana fitur itu ADA: "Android" jika hanya Android, selain itu "Aplikasi".
 */
export function unavailableBadgeKey(item: NavItem, capabilities: Capabilities): string | undefined {
  if (!item.requires || capabilities[item.requires]) return undefined;
  return isAndroidOnly(item.requires) ? 'nav.androidOnly' : 'nav.appOnly';
}

/**
 * Item aktif = item dengan path terpanjang yang cocok. Jadi `/focus/stats` mengaktifkan
 * Perkembangan, bukan Produktif, sementara `/focus/boards/1` tetap mengaktifkan Produktif.
 */
export function findActiveNavKey(pathname: string): string | undefined {
  let best: { key: string; length: number } | undefined;
  for (const item of navItems) {
    for (const path of [item.path, ...(item.alsoAt ?? [])]) {
      if (matches(path, pathname) && (!best || path.length > best.length)) {
        best = { key: item.key, length: path.length };
      }
    }
  }
  return best?.key;
}
