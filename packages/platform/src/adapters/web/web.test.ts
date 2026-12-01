import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPlatform } from '../../create-platform';
import { PlatformUnsupportedError } from '../../errors';
import { createWebSecureStorage } from './secure-storage';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('SecureStorage web', () => {
  it('menyimpan, membaca, lalu menghapus nilai', async () => {
    const storage = createWebSecureStorage();
    await storage.set('session', 'abc');
    expect(await storage.get('session')).toBe('abc');
    await storage.remove('session');
    expect(await storage.get('session')).toBeNull();
  });

  it('tidak mengembalikan nilai basi setelah kunci dihapus di luar adapter (tab lain logout)', async () => {
    const storage = createWebSecureStorage();
    await storage.set('session', 'abc');
    localStorage.removeItem('lb:session');
    expect(await storage.get('session')).toBeNull();
  });

  it('tetap bekerja di memori saat localStorage melempar error', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('SecurityError');
    });
    const storage = createWebSecureStorage();
    await storage.set('session', 'abc');
    expect(await storage.get('session')).toBe('abc');
  });
});

describe('createPlatform("web")', () => {
  it('menandai Guard dan Wake Up tidak didukung', () => {
    const platform = createPlatform('web');
    expect(platform.kind).toBe('web');
    expect(platform.guard.isSupported()).toBe(false);
    expect(platform.wakeAlarm.isSupported()).toBe(false);
  });

  it('menolak memanggil Guard di web dengan PlatformUnsupportedError', async () => {
    await expect(createPlatform('web').guard.start()).rejects.toBeInstanceOf(
      PlatformUnsupportedError,
    );
  });
});
