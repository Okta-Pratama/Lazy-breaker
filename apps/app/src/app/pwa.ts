import { registerSW } from 'virtual:pwa-register';
import { useUpdateStore } from './update-store';

// Aplikasi yang dipasang di layar utama bisa terbuka berhari-hari tanpa navigasi.
const CHECK_UPDATE_MS = 60 * 60 * 1000;

/** Hanya untuk web; Android & Windows sudah membawa berkasnya sendiri. */
export function registerOfflineWeb(): void {
  const update = registerSW({
    onNeedRefresh: () => useUpdateStore.getState().offer(() => void update()),
    onRegisteredSW: (_, registration) => {
      if (!registration) return;
      setInterval(() => {
        // Gagal saat offline itu wajar; dicoba lagi pada putaran berikutnya.
        if (navigator.onLine) void registration.update().catch(() => undefined);
      }, CHECK_UPDATE_MS);
    },
    onRegisterError: (error: unknown) => console.warn('Mode offline web tidak aktif', error),
  });
}
