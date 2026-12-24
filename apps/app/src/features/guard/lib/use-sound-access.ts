import { useEffect, useState } from 'react';
import { usePlatform } from '@/app/use-platform';

/** Izin Jangan Ganggu di HP ini; `null` = belum diketahui atau perangkat ini tidak memerlukannya. */
export function useSoundAccess(): boolean | null {
  const { soundMode } = usePlatform();
  const [access, setAccess] = useState<boolean | null>(null);
  useEffect(() => {
    if (!soundMode.isSupported()) return;
    let alive = true;
    const read = () => {
      soundMode.hasAccess().then(
        (value) => alive && setAccess(value),
        () => undefined,
      );
    };
    read();
    // Izinnya diberikan di layar Android, jadi dibaca ulang saat pengguna kembali.
    const onVisible = () => document.visibilityState === 'visible' && read();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [soundMode]);
  return access;
}
