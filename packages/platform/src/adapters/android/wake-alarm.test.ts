import { describe, expect, it, vi } from 'vitest';
import { createAndroidWakeAlarm, type WakeAlarmPluginApi } from './wake-alarm';

function fakePlugin() {
  const listeners = new Map<string, (data: unknown) => void>();
  const remove = vi.fn(() => Promise.resolve());
  const plugin = {
    getPermissionStatus: vi.fn(() =>
      Promise.resolve({
        exactAlarm: true,
        fullScreenIntent: false,
        notifications: true,
        camera: false,
      }),
    ),
    openPermissionSettings: vi.fn(() => Promise.resolve()),
    applyConfig: vi.fn(() => Promise.resolve()),
    getStatus: vi.fn(() => Promise.resolve({ configGeneratedAt: null, next: null })),
    testRing: vi.fn(() => Promise.resolve()),
    pullLogs: vi.fn(() => Promise.resolve({ logs: [], cursor: 'c1' })),
    addListener: vi.fn((event: string, cb: (data: unknown) => void) => {
      listeners.set(event, cb);
      return Promise.resolve({ remove });
    }),
  };
  return { plugin: plugin as unknown as WakeAlarmPluginApi & typeof plugin, listeners, remove };
}

describe('createAndroidWakeAlarm', () => {
  it('meneruskan panggilan ke plugin dengan bentuk argumen Capacitor', async () => {
    const { plugin } = fakePlugin();
    const wake = createAndroidWakeAlarm(plugin);
    expect(wake.isSupported()).toBe(true);
    expect((await wake.getPermissionStatus()).fullScreenIntent).toBe(false);
    await wake.openPermissionSettings('camera');
    expect(plugin.openPermissionSettings).toHaveBeenCalledWith({ type: 'camera' });
    await wake.applyConfig({ version: 1 });
    expect(plugin.applyConfig).toHaveBeenCalledWith({ config: { version: 1 } });
    await wake.testRing({ seconds: 5 });
    expect(plugin.testRing).toHaveBeenCalledWith({ seconds: 5 });
    expect(await wake.pullLogs(null)).toEqual({ logs: [], cursor: 'c1' });
    expect(plugin.pullLogs).toHaveBeenCalledWith({ since: null });
  });

  it('listener wakeDismissed bisa dilepas', async () => {
    const { plugin, listeners, remove } = fakePlugin();
    const wake = createAndroidWakeAlarm(plugin);
    const cb = vi.fn();
    const off = wake.onDismissed(cb);
    await Promise.resolve();
    listeners.get('wakeDismissed')?.({ logId: 'L1' });
    expect(cb).toHaveBeenCalledWith({ logId: 'L1' });
    off();
    expect(remove).toHaveBeenCalled();
  });
});
