import type { ActivityEvent, IdlePort } from '@lazy-breaker/platform';

/**
 * Idle palsu untuk tes. Default "selalu aktif" (input terakhir = sekarang), supaya tes yang
 * melompatkan jam tidak tiba-tiba memunculkan dialog idle. Tes idle memakai `lastInputAt` dan
 * `activity()` untuk mensimulasikan pengguna pergi lalu kembali.
 */
export class FakeIdle implements IdlePort {
  private last: number | null = null;
  private readonly listeners = new Set<(event: ActivityEvent) => void>();

  /** Pengguna terakhir menyentuh perangkat pada `ms`; null = selalu aktif. */
  setLastInput(ms: number | null): void {
    this.last = ms;
  }

  /** Pengguna kembali: input baru sekarang. */
  activity(at = Date.now()): void {
    const previous = this.last ?? at;
    this.last = null;
    for (const listener of this.listeners) listener({ at, previous });
  }

  getIdleSeconds(): Promise<number> {
    return Promise.resolve(this.last === null ? 0 : Math.floor((Date.now() - this.last) / 1000));
  }

  lastInputAt(): Promise<number> {
    return Promise.resolve(this.last ?? Date.now());
  }

  onActivity(listener: (event: ActivityEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
