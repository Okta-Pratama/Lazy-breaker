import {
  AlarmClock,
  Bell,
  CircleHelp,
  CircleUserRound,
  MoonStar,
  SlidersHorizontal,
  Sparkles,
  Target,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useMediaQuery } from './use-media-query';

export type SettingsSection =
  'general' | 'reminders' | 'prayer' | 'focus' | 'finance' | 'guard' | 'coach' | 'account' | 'help';

export const SETTINGS_ICONS: Record<SettingsSection, LucideIcon> = {
  general: SlidersHorizontal,
  reminders: Bell,
  prayer: MoonStar,
  focus: Target,
  finance: Wallet,
  guard: AlarmClock,
  coach: Sparkles,
  account: CircleUserRound,
  help: CircleHelp,
};

/** Urutan bagian Pengaturan (About #260): yang umum, tiap fitur, lalu akun dan bantuan. */
export const SETTINGS_GROUPS: readonly (readonly SettingsSection[])[] = [
  ['general', 'reminders'],
  ['prayer', 'focus', 'finance', 'guard', 'coach'],
  ['account', 'help'],
];

export const settingsPath = (section: SettingsSection) => `/settings/${section}`;

/** Cukup lebar untuk daftar bagian di kiri dan isinya di kanan. */
export const useWideSettings = () => useMediaQuery('(min-width: 1024px)');
