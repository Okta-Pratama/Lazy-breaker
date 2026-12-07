import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type { FileExportPort } from '../../ports';

export interface AndroidFileExportDeps {
  writeCache(path: string, base64: string): Promise<string>;
  share(options: { title: string; files: string[] }): Promise<void>;
  /** Hapus semua ekspor lama di cache. */
  clearExports(): Promise<void>;
}

async function toBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

const EXPORT_DIR = 'exports';

const defaultDeps: AndroidFileExportDeps = {
  async writeCache(path, data) {
    const { uri } = await Filesystem.writeFile({
      path,
      data,
      directory: Directory.Cache,
      recursive: true,
    });
    return uri;
  },
  async share(options) {
    await Share.share(options);
  },
  async clearExports() {
    await Filesystem.rmdir({ path: EXPORT_DIR, directory: Directory.Cache, recursive: true });
  },
};

/** Plugin Share menolak dengan pesan ini saat lembar bagikan ditutup tanpa memilih aplikasi. */
const isCancel = (error: unknown) => error instanceof Error && /cancel/i.test(error.message);

/**
 * Android: file ditulis ke cache aplikasi lalu dibuka di lembar bagikan, jadi pengguna bisa
 * menyimpannya ke Google Drive, Files, atau mengirimnya langsung. Tidak butuh izin penyimpanan.
 */
export function createAndroidFileExport(deps: AndroidFileExportDeps = defaultDeps): FileExportPort {
  return {
    async save(file) {
      // Aplikasi tujuan (mis. Drive) bisa membaca file beberapa saat setelah lembar bagikan
      // ditutup, jadi file dibiarkan dan ekspor lama baru dibersihkan saat ekspor berikutnya.
      await deps.clearExports().catch(() => undefined);
      // Folder unik per ekspor supaya nama file asli tetap terlihat di aplikasi tujuan.
      const path = `${EXPORT_DIR}/${String(Date.now())}/${file.name}`;
      const uri = await deps.writeCache(path, await toBase64(file.data));
      try {
        await deps.share({ title: file.name, files: [uri] });
        return 'shared';
      } catch (error) {
        if (isCancel(error)) return 'cancelled';
        throw error;
      }
    },
  };
}
