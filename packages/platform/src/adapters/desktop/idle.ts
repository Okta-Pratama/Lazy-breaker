import type { ActivityEvent, IdlePort } from '../../ports';
import { tauriInvoke, type Invoke } from './tauri';

const POLL_MS = 1_000;

/**
 * Windows: input keyboard/mouse di **seluruh sistem** (`GetLastInputInfo`, 11-fitur-tim §5.3),
 * jadi mengetik di aplikasi lain tidak dianggap idle. Bila native tidak menjawab (bukan
 * Windows), pakai adapter web (input di jendela aplikasi saja).
 */
export function createDesktopIdle(
  fallback: IdlePort,
  options: {
    call?: Invoke;
    now?: () => number;
    setInterval?: (fn: () => void, ms: number) => unknown;
    clearInterval?: (id: unknown) => void;
  } = {},
): IdlePort {
  const call = options.call ?? tauriInvoke;
  const now = options.now ?? (() => Date.now());
  const startTimer = options.setInterval ?? ((fn, ms) => globalThis.setInterval(fn, ms));
  const stopTimer =
    options.clearInterval ??
    ((id) => globalThis.clearInterval(id as ReturnType<typeof globalThis.setInterval>));

  const nativeLastInput = async (): Promise<number | null> => {
    try {
      const value = await call('idle_last_input_at');
      return typeof value === 'number' ? value : null;
    } catch {
      return null;
    }
  };

  const lastInputAt = async () => (await nativeLastInput()) ?? fallback.lastInputAt();

  return {
    lastInputAt,
    async getIdleSeconds() {
      return Math.max(0, Math.floor((now() - (await lastInputAt())) / 1000));
    },
    onActivity(listener) {
      const stopFallback = fallback.onActivity(listener);
      let previous: number | null = null;
      // Native tidak punya event input; bandingkan waktu input terakhir tiap detik.
      const timer = startTimer(() => {
        void nativeLastInput().then((at) => {
          if (at === null) return;
          if (previous !== null && at > previous) {
            const event: ActivityEvent = { at, previous };
            listener(event);
          }
          previous = at;
        });
      }, POLL_MS);
      return () => {
        stopTimer(timer);
        stopFallback();
      };
    },
  };
}
