// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAndroidFileExport } from './adapters/android/file-export';
import { createDesktopFileExport } from './adapters/desktop/file-export';
import { createWebFileExport } from './adapters/web/file-export';

const file = {
  name: 'Rencana.png',
  mimeType: 'image/png',
  data: new Blob([new Uint8Array([104, 105])], { type: 'image/png' }),
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('web', () => {
  it('mengunduh lewat tautan dengan nama file', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect(this.download).toBe('Rencana.png');
      expect(this.href).toBe('blob:x');
    });
    expect(await createWebFileExport().save(file)).toBe('saved');
    expect(click).toHaveBeenCalledOnce();
    expect(document.querySelector('a')).toBeNull();
  });
});

describe('android', () => {
  const deps = () => ({
    writeCache: vi.fn((path: string) => Promise.resolve(`file:///cache/${path}`)),
    share: vi.fn(() => Promise.resolve()),
    clearExports: vi.fn(() => Promise.resolve()),
  });

  it('membersihkan ekspor lama, menulis ke cache (base64), lalu membuka lembar bagikan', async () => {
    const d = deps();
    expect(await createAndroidFileExport(d).save(file)).toBe('shared');
    const [path, base64] = d.writeCache.mock.calls[0] as unknown as [string, string];
    expect(path).toMatch(/^exports\/\d+\/Rencana\.png$/);
    expect(base64).toBe('aGk=');
    expect(d.share).toHaveBeenCalledWith({
      title: 'Rencana.png',
      files: [`file:///cache/${path}`],
    });
    expect(d.clearExports.mock.invocationCallOrder[0]).toBeLessThan(
      d.writeCache.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it('lembar bagikan ditutup → cancelled; error lain diteruskan', async () => {
    const d = deps();
    d.share.mockRejectedValueOnce(new Error('Share canceled'));
    expect(await createAndroidFileExport(d).save(file)).toBe('cancelled');
    d.share.mockRejectedValueOnce(new Error('No app'));
    await expect(createAndroidFileExport(d).save(file)).rejects.toThrow('No app');
  });
});

describe('desktop', () => {
  it('mengirim nama + byte ke save_file_as; false = dibatalkan', async () => {
    const call = vi.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    const port = createDesktopFileExport(call);
    expect(await port.save(file)).toBe('saved');
    expect(call).toHaveBeenCalledWith('save_file_as', { name: 'Rencana.png', data: [104, 105] });
    expect(await port.save(file)).toBe('cancelled');
  });
});
