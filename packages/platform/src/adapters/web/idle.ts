import type { IdlePort } from '../../ports';

/** Perkiraan kasar: tab tersembunyi dianggap idle sejak disembunyikan. */
export function createWebIdle(now: () => number = () => Date.now()): IdlePort {
  let hiddenSince: number | null = null;
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      hiddenSince = document.visibilityState === 'hidden' ? now() : null;
    });
  }
  return {
    getIdleSeconds: () =>
      Promise.resolve(hiddenSince === null ? 0 : Math.floor((now() - hiddenSince) / 1000)),
  };
}
