import { invoke } from '@tauri-apps/api/core';
import type { FileExportPort } from '../../ports';

type Invoke = (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;

/**
 * Windows: perintah `save_file_as` (export.rs) membuka dialog "Simpan sebagai" lalu menulis
 * file ke lokasi pilihan pengguna. Sengaja tanpa plugin fs, jadi WebView tidak punya akses
 * tulis ke folder mana pun selain file yang baru dipilih pengguna.
 */
export function createDesktopFileExport(call: Invoke = invoke): FileExportPort {
  return {
    async save(file) {
      const data = Array.from(new Uint8Array(await file.data.arrayBuffer()));
      const saved = await call('save_file_as', { name: file.name, data });
      return saved === true ? 'saved' : 'cancelled';
    },
  };
}
