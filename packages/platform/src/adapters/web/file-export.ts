import type { FileExportPort } from '../../ports';

/** Unduhan lewat tautan sementara; URL objek dilepas setelah browser mengambilnya. */
export function createWebFileExport(): FileExportPort {
  return {
    save(file) {
      const url = URL.createObjectURL(file.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name;
      link.rel = 'noopener';
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      return Promise.resolve('saved');
    },
  };
}
