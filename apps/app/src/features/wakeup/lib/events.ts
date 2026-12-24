/** Dipancarkan setelah alarm/pengaturan berubah, agar HP langsung menjadwalkan ulang. */
export const WAKE_CHANGED = 'lb:wake-changed';

export function notifyWakeChanged(): void {
  window.dispatchEvent(new Event(WAKE_CHANGED));
}
