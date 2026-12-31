import {
  AlarmClock,
  Bell,
  Bot,
  CircleHelp,
  CircleUserRound,
  Gauge,
  MoonStar,
  SlidersHorizontal,
  Sparkles,
  Target,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useMediaQuery } from './use-media-query';

export type SettingsSection =
  | 'general'
  | 'reminders'
  | 'prayer'
  | 'focus'
  | 'finance'
  | 'guard'
  | 'assistant'
  | 'coach'
  | 'account'
  | 'help'
  | 'users'
  | 'limits';

export const SETTINGS_ICONS: Record<SettingsSection, LucideIcon> = {
  general: SlidersHorizontal,
  reminders: Bell,
  prayer: MoonStar,
  focus: Target,
  finance: Wallet,
  guard: AlarmClock,
  assistant: Bot,
  coach: Sparkles,
  account: CircleUserRound,
  help: CircleHelp,
  users: Users,
  limits: Gauge,
};

/** Urutan bagian Pengaturan (About #260): yang umum, tiap fitur, lalu akun dan bantuan. */
export const SETTINGS_GROUPS: readonly (readonly SettingsSection[])[] = [
  ['general', 'reminders'],
  ['prayer', 'focus', 'finance', 'guard', 'assistant', 'coach'],
  ['account', 'help'],
];

/** Hanya tampil untuk admin aplikasi (About #279, #283). */
export const ADMIN_SETTINGS: readonly SettingsSection[] = ['users', 'limits'];

export const settingsPath = (section: SettingsSection) => `/settings/${section}`;

/** Cukup lebar untuk daftar bagian di kiri dan isinya di kanan. */
export const useWideSettings = () => useMediaQuery('(min-width: 1024px)');
