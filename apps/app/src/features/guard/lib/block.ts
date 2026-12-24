import type { BlockScreen } from '@lazy-breaker/platform';
import type { TFunction } from 'i18next';

/** Tombol utama layar blokir (sama dengan `BlockActivity.primaryRoute`). */
export type BlockPrimary =
  { kind: 'route'; route: string; label: string } | { kind: 'done'; label: string } | null;

export const TEST_REASON = 'test';
export const TEST_CLOSE_SECONDS = 10;

export function blockTitle(t: TFunction, s: BlockScreen): string {
  switch (s.reason) {
    case 'schedule_strict':
    case 'schedule_focus':
      return t('guard.block.title.schedule');
    case 'lazy_lock':
    case 'session_focus':
    case 'test':
      return t(`guard.block.title.${s.reason}`);
    case 'app_cap':
      return t('guard.block.title.app_cap', { app: s.appName });
    default:
      return t('guard.block.title.quota_exhausted');
  }
}

export function blockMessage(t: TFunction, s: BlockScreen): string {
  switch (s.reason) {
    case 'schedule_strict':
    case 'schedule_focus':
      return t(`guard.block.message.${s.reason}`, { title: s.windowTitle ?? '' });
    case 'lazy_lock':
      return t('guard.block.message.lazy_lock', {
        progress: s.productiveMinutes,
        required: s.requiredMinutes,
        minutes: s.unlockMinutes,
      });
    case 'session_focus':
      return t('guard.block.message.session_focus', { session: s.sessionName ?? '' });
    case 'app_cap':
      return t('guard.block.message.app_cap', { app: s.appName });
    case 'test':
      return t('guard.block.message.test');
    default:
      return t('guard.block.message.quota_exhausted');
  }
}

export function blockPrimary(t: TFunction, s: BlockScreen): BlockPrimary {
  switch (s.reason) {
    case 'schedule_strict':
      return null;
    case 'session_focus':
      return { kind: 'route', route: '/focus?view=log', label: t('guard.block.openSession') };
    case 'test':
      return { kind: 'done', label: t('guard.block.done') };
    default:
      return {
        kind: 'route',
        route: `/focus?start=${s.unlockMinutes}`,
        label: t('guard.block.focus', { minutes: s.unlockMinutes }),
      };
  }
}

/** Detik tersisa sampai `iso` (dibulatkan ke atas, minimal 0). */
export function secondsUntil(iso: string | null, now: number): number | null {
  if (!iso) return null;
  const at = Date.parse(iso);
  if (Number.isNaN(at)) return null;
  return Math.max(0, Math.ceil((at - now) / 1000));
}
