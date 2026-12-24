import { describe, expect, it, vi } from 'vitest';
import { createAndroidSoundMode } from './sound-mode';

describe('createAndroidSoundMode', () => {
  it('membaca akses dan membungkus konfigurasi sesuai kontrak plugin', async () => {
    const plugin = {
      getStatus: vi.fn().mockResolvedValue({ access: true }),
      openAccessSettings: vi.fn().mockResolvedValue(undefined),
      applyConfig: vi.fn().mockResolvedValue(undefined),
    };
    const port = createAndroidSoundMode(plugin);
    expect(await port.hasAccess()).toBe(true);
    await port.applyConfig({ version: 1, windows: [] });
    expect(plugin.applyConfig).toHaveBeenCalledWith({ config: { version: 1, windows: [] } });
  });
});
