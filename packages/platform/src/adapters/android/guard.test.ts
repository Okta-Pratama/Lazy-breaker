import { describe, expect, it, vi } from 'vitest';
import type { GuardEventRecord } from '../../ports';
import { createAndroidGuard, type GuardPluginApi } from './guard';

function fakePlugin() {
  const listeners = new Map<string, (data: unknown) => void>();
  const remove = vi.fn(() => Promise.resolve());
  const plugin = {
    getPermissionStatus: vi.fn(),
    openPermissionSettings: vi.fn(() => Promise.resolve()),
    getDeviceInfo: vi.fn(),
    listInstalledApps: vi.fn(() =>
      Promise.resolve({ apps: [{ id: 'com.game', label: 'Game', category: 'game' as const }] }),
    ),
    getProtectedApps: vi.fn(() => Promise.resolve({ apps: ['com.dialer'] })),
    applyConfig: vi.fn(() => Promise.resolve()),
    start: vi.fn(),
    stop: vi.fn(),
    getStatus: vi.fn(),
    pullUsage: vi.fn(() =>
      Promise.resolve({ usage: [], events: [], interruption: null, cursor: 'c' }),
    ),
    testBlock: vi.fn(),
    addListener: vi.fn((event: string, cb: (data: unknown) => void) => {
      listeners.set(event, cb);
      return Promise.resolve({ remove });
    }),
  };
  return { plugin: plugin as unknown as GuardPluginApi & typeof plugin, listeners, remove };
}

describe('createAndroidGuard', () => {
  it('membungkus argumen & membuka hasil plugin', async () => {
    const { plugin } = fakePlugin();
    const guard = createAndroidGuard(plugin);
    expect(guard.isSupported()).toBe(true);
    await guard.openPermissionSettings('overlay');
    expect(plugin.openPermissionSettings).toHaveBeenCalledWith({ type: 'overlay' });
    expect(await guard.listInstalledApps()).toEqual([
      { id: 'com.game', label: 'Game', category: 'game' },
    ]);
    expect(await guard.getProtectedApps()).toEqual(['com.dialer']);
    await guard.applyConfig({ version: 1 });
    expect(plugin.applyConfig).toHaveBeenCalledWith({ config: { version: 1 } });
    await guard.pullUsage(null);
    expect(plugin.pullUsage).toHaveBeenCalledWith({ since: null });
  });

  it('event & navigasi diteruskan; berhenti melepas listener native', async () => {
    const { plugin, listeners, remove } = fakePlugin();
    const guard = createAndroidGuard(plugin);
    const events: GuardEventRecord[] = [];
    const routes: string[] = [];
    const stopEvents = guard.onEvent((e) => events.push(e));
    guard.onNavigate((r) => routes.push(r));
    const record = { id: '1', kind: 'blocked', appId: 'com.game', at: 'x', details: {} };
    listeners.get('guardEvent')?.(record);
    listeners.get('guardNavigate')?.({ route: '/focus?start=25' });
    expect(events).toEqual([record]);
    expect(routes).toEqual(['/focus?start=25']);
    await Promise.resolve();
    stopEvents();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('berhenti sebelum listener native siap tetap melepasnya', async () => {
    const { plugin, remove } = fakePlugin();
    const stop = createAndroidGuard(plugin).onEvent(() => undefined);
    stop();
    await Promise.resolve();
    await Promise.resolve();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('plugin native tidak ada (APK lama / web): listener gagal tanpa unhandled rejection', async () => {
    const { plugin } = fakePlugin();
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    plugin.addListener.mockImplementation(() =>
      Promise.reject(new Error('"Guard" plugin is not implemented on web')),
    );
    const guard = createAndroidGuard(plugin);
    const stopEvent = guard.onEvent(() => undefined);
    const stopNavigate = guard.onNavigate(() => undefined);
    await new Promise((resolve) => setTimeout(resolve, 0));
    process.off('unhandledRejection', unhandled);
    expect(unhandled).not.toHaveBeenCalled();
    stopEvent();
    stopNavigate();
  });
});
