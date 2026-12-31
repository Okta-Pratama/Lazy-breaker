import type { Capabilities } from '@lazy-breaker/platform';
import {
  AlarmClock,
  ChartColumn,
  House,
  MessageCircleMore,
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
  {
    key: 'today',
    path: '/',
    alsoAt: ['/notices'],
    icon: House,
    labelKey: 'nav.today',
    mobile: 'primary',
  },
  // Di sidebar letaknya di atas, bersama Cari dan Pemberitahuan (About #279).
  {
    key: 'assistant',
    path: '/assistant',
    icon: MessageCircleMore,
    labelKey: 'nav.assistant',
    mobile: 'more',
  },
  // Jadwal, tugas dengan timernya, dan buku milikku (About #172, #243).
  {
    key: 'focus',
    path: '/focus',
    alsoAt: ['/schedule', '/books', '/notebooks', '/workspace'],
    icon: Target,
    labelKey: 'nav.focus',
    mobile: 'primary',
  },
  {
    key: 'finance',
    path: '/finance',
    icon: Wallet,
    labelKey: 'nav.finance',
    mobile: 'primary',
  },
  // Kunci aplikasi, alarm, dan senyap otomatis dalam satu halaman (About #167).
  {
    key: 'guard',
    path: '/guard',
    alsoAt: ['/wakeup'],
    icon: AlarmClock,
    labelKey: 'nav.guard',
    shortLabelKey: 'nav.guardShort',
    mobile: 'primary',
    requires: 'appGuard',
  },
  // Angka dan saran mingguan jadi satu (About #168).
  {
    key: 'stats',
    path: '/focus/stats',
    alsoAt: ['/coach'],
    icon: ChartColumn,
    labelKey: 'nav.stats',
    mobile: 'more',
  },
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

/** Tim yang halamannya sedang dibuka; `''` = daftar tim atau undangan, `null` = bukan soal tim. */
export function activeTeamId(pathname: string): string | null {
  if (matches('/invite', pathname)) return '';
  return matches('/spaces', pathname) ? (pathname.split('/')[2] ?? '') : null;
}
