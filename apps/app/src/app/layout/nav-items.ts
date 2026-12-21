import type { Capabilities } from '@lazy-breaker/platform';
import {
  AlarmClock,
  BookOpen,
  CalendarDays,
  ChartColumn,
  House,
  Settings,
  Shapes,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { isAndroidOnly } from '@/shared/is-android-only';

export interface NavItem {
  key: string;
  path: string;
  icon: LucideIcon;
  /** Kunci i18n untuk label. */
  labelKey: string;
  /** `primary` tampil di bottom nav; `more` masuk ke sheet "Lainnya". */
  mobile: 'primary' | 'more';
  /** Kemampuan perangkat yang dibutuhkan; jika tidak ada, item diberi badge "Aplikasi". */
  requires?: keyof Capabilities;
  /**
   * Item utama bottom nav yang disorot saat item ini terbuka di HP, bila halaman ini
   * bagian dari menu itu (Statistik dibuka dari Produktif).
   */
  mobileParent?: string;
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
  { key: 'focus', path: '/focus', icon: Target, labelKey: 'nav.focus', mobile: 'primary' },
  { key: 'workspace', path: '/workspace', icon: Shapes, labelKey: 'nav.workspace', mobile: 'more' },
  // Sejak About #154: pemilih ruang hanya tampil bila sudah punya ruang tim, jadi ruang tim
  // perlu pintu masuk sendiri.
  { key: 'spaces', path: '/spaces', icon: Users, labelKey: 'nav.spaces', mobile: 'more' },
  // Sejak Fase 5D (09 §3): Keuangan di bottom nav, Buku pindah ke Lainnya.
  {
    key: 'finance',
    path: '/finance',
    icon: Wallet,
    labelKey: 'nav.finance',
    mobile: 'primary',
  },
  { key: 'books', path: '/books', icon: BookOpen, labelKey: 'nav.books', mobile: 'more' },
  {
    key: 'guard',
    path: '/guard',
    icon: ShieldCheck,
    labelKey: 'nav.guard',
    mobile: 'more',
    requires: 'appGuard',
  },
  {
    key: 'wakeup',
    path: '/wakeup',
    icon: AlarmClock,
    labelKey: 'nav.wakeup',
    mobile: 'more',
    requires: 'wakeUp',
  },
  {
    key: 'stats',
    path: '/focus/stats',
    icon: ChartColumn,
    labelKey: 'nav.stats',
    mobile: 'more',
    mobileParent: 'focus',
  },
  { key: 'coach', path: '/coach', icon: Sparkles, labelKey: 'nav.coach', mobile: 'more' },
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
 * Statistik, bukan Produktif, sementara `/focus/boards/1` tetap mengaktifkan Produktif.
 */
export function findActiveNavKey(pathname: string): string | undefined {
  let best: NavItem | undefined;
  for (const item of navItems) {
    if (matches(item.path, pathname) && (!best || item.path.length > best.path.length)) {
      best = item;
    }
  }
  return best?.key;
}

/** Item bottom nav yang disorot di HP: induknya bila halaman ini bagian dari menu utama. */
export function findMobileActiveKey(pathname: string): string | undefined {
  const key = findActiveNavKey(pathname);
  return navItems.find((i) => i.key === key)?.mobileParent ?? key;
}
