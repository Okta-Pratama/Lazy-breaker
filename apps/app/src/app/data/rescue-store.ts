import { browserStorage } from '@/shared/browser-storage';

/**
 * Catatan darurat di `localStorage` (About #197, #204): satu-satunya penyimpanan peramban yang
 * selesai menulis sebelum halaman mati. Biasanya hanya ada sepersekian detik, sampai isinya
 * tersimpan di database lokal.
 */
const PREFIX = { board: 'lb:board-draft:', page: 'lb:book-page:' } as const;

export interface RescueStore {
  /** Melempar bila tempatnya penuh. */
  set: (id: string, body: string) => void;
  get: (id: string) => string | null;
  remove: (id: string) => void;
  ids: () => string[];
}

export function rescueStore(
  kind: keyof typeof PREFIX,
  userId: string,
  storage: Storage | null = browserStorage(),
): RescueStore {
  const prefix = `${PREFIX[kind]}${userId}:`;
  return {
    set: (id, body) => storage?.setItem(prefix + id, body),
    get: (id) => storage?.getItem(prefix + id) ?? null,
    remove: (id) => storage?.removeItem(prefix + id),
    ids: () => keys(storage, prefix).map((key) => key.slice(prefix.length)),
  };
}

/** Hapus catatan semua akun di perangkat ini; isinya milik pribadi, sama seperti database lokal. */
export function clearRescueNotes(storage: Storage | null = browserStorage()): void {
  for (const prefix of Object.values(PREFIX))
    for (const key of keys(storage, prefix)) storage?.removeItem(key);
}

const keys = (storage: Storage | null, prefix: string) =>
  Object.keys(storage ?? {}).filter((key) => key.startsWith(prefix));
