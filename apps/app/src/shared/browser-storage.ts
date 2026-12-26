/** `localStorage`, atau `null` bila tidak ada atau dilarang (mode privat ketat). */
export function browserStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}
