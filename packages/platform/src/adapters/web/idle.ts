import type { ActivityEvent, IdlePort } from '../../ports';

const INPUT_EVENTS = ['keydown', 'pointerdown', 'pointermove', 'wheel', 'touchstart', 'scroll'];
const NOTIFY_EVERY_MS = 1_000;

/**
 * Input di tab ini (keyboard, mouse, scroll, sentuh). Tab yang kembali terlihat dihitung sebagai
 * input; selama tersembunyi tidak ada input, jadi idle-nya terhitung sejak input terakhir.
 * Idle Detection API Chrome sengaja tidak dipakai (izin tambahan, hanya Chrome; About #100).
 */
export function createWebIdle(
  options: {
    now?: () => number;
    target?: EventTarget;
    documentTarget?: EventTarget;
  } = {},
): IdlePort {
  const now = options.now ?? (() => Date.now());
  const target = options.target ?? (typeof window !== 'undefined' ? window : undefined);
  const doc = options.documentTarget ?? (typeof document !== 'undefined' ? document : undefined);
  let last = now();
  let lastNotified = -Infinity;
  const listeners = new Set<(event: ActivityEvent) => void>();

  const record = () => {
    const at = now();
    const previous = last;
    last = at;
    // Gerakan mouse beruntun dibatasi; jeda panjang selalu diteruskan.
    if (at - lastNotified < NOTIFY_EVERY_MS && at - previous < NOTIFY_EVERY_MS) return;
    lastNotified = at;
    for (const listener of listeners) listener({ at, previous });
  };

  for (const type of INPUT_EVENTS) {
    target?.addEventListener(type, record, { capture: true, passive: true });
  }
  doc?.addEventListener('visibilitychange', () => {
    if (typeof document === 'undefined' || document.visibilityState === 'visible') record();
  });

  return {
    getIdleSeconds: () => Promise.resolve(Math.max(0, Math.floor((now() - last) / 1000))),
    lastInputAt: () => Promise.resolve(last),
    onActivity(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
