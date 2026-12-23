import { z } from 'zod';

export interface DownloadLinks {
  android: string | null;
  windows: string | null;
}

const url = z.url({ protocol: /^https?$/ });

/** Tautan unduhan dari variabel lingkungan; kosong/tidak valid → "Segera hadir". */
export function downloadLinks(env: ImportMetaEnv = import.meta.env): DownloadLinks {
  const read = (value: string | undefined) => {
    const parsed = url.safeParse(value?.trim());
    return parsed.success ? parsed.data : null;
  };
  return {
    android: read(env.VITE_DOWNLOAD_ANDROID_URL),
    windows: read(env.VITE_DOWNLOAD_WINDOWS_URL),
  };
}
