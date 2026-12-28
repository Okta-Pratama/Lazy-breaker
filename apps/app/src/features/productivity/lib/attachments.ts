/** Sama dengan batas bucket `card-files` di server. */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

/** Tautan yang ditempel: alamat lengkap, atau tanpa "https://". Nama tampilnya situsnya. */
export function linkFrom(text: string): { name: string; url: string } | null {
  const raw = text.trim();
  if (raw === '' || /\s/.test(raw)) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (!url.hostname.includes('.')) return null;
    return { name: url.hostname.replace(/^www\./, ''), url: url.href };
  } catch {
    return null;
  }
}

export function fileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / 1024 / 1024).toLocaleString('id', { maximumFractionDigits: 1 })} MB`;
  }
  return `${String(Math.max(1, Math.round(bytes / 1024)))} KB`;
}
