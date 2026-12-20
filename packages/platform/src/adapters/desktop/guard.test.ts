import { describe, expect, it, vi } from 'vitest';
import type { BlockScreen, GuardEventRecord } from '../../ports';
import { createDesktopBlockScreen } from './block-screen';
import { createDesktopGuard } from './guard';
import type { Listen } from './tauri';

function fakeTauri(results: Record<string, unknown> = {}) {
  const call = vi.fn((cmd: string, args?: Record<string, unknown>) =>
    Promise.resolve(args === undefined ? results[cmd] : (results[cmd] ?? null)),
  );
  const listeners = new Map<string, (payload: unknown) => void>();
  const unlisten = vi.fn();
  const listen: Listen = vi.fn((event: string, cb: (payload: unknown) => void) => {
    listeners.set(event, cb);
    return Promise.resolve(unlisten);
  });
  return { call, listen, listeners, unlisten };
}

describe('createDesktopGuard', () => {
  it('memanggil perintah Tauri dengan argumen yang benar', async () => {
    const { call, listen } = fakeTauri({
      guard_list_installed_apps: [{ id: 'steam.exe', label: 'Steam', category: 'game' }],
      guard_get_protected_apps: ['explorer.exe'],
      guard_pick_app: null,
      guard_pull_usage: { usage: [], events: [], interruption: null, cursor: 'c' },
    });
    const guard = createDesktopGuard(call, listen, true);
    expect(guard.isSupported()).toBe(true);
    expect(await guard.listInstalledApps()).toEqual([
      { id: 'steam.exe', label: 'Steam', category: 'game' },
    ]);
    expect(await guard.getProtectedApps()).toEqual(['explorer.exe']);
    expect(await guard.pickApp()).toBeNull();
    expect(call).toHaveBeenCalledWith('guard_pick_app');
    await guard.applyConfig({ version: 1 });
    expect(call).toHaveBeenCalledWith('guard_apply_config', { config: { version: 1 } });
    await guard.pullUsage('2026-12-20T00:00:00.000Z');
    expect(call).toHaveBeenCalledWith('guard_pull_usage', { since: '2026-12-20T00:00:00.000Z' });
    await guard.start();
    await guard.testBlock();
    expect(call).toHaveBeenCalledWith('guard_start');
    expect(call).toHaveBeenCalledWith('guard_test_block');
  });

  it('Windows tidak punya layar izin: membuka pengaturan tidak memanggil native', async () => {
    const { call, listen } = fakeTauri();
    await createDesktopGuard(call, listen, true).openPermissionSettings('overlay');
    expect(call).not.toHaveBeenCalled();
  });

  it('bukan Windows = tidak didukung (tauri dev di Mac)', () => {
    const { call, listen } = fakeTauri();
    expect(createDesktopGuard(call, listen, false).isSupported()).toBe(false);
  });

  it('event & navigasi diteruskan; berhenti melepas listener', async () => {
    const { call, listen, listeners, unlisten } = fakeTauri();
    const guard = createDesktopGuard(call, listen, true);
    const events: GuardEventRecord[] = [];
    const routes: string[] = [];
    const stop = guard.onEvent((e) => events.push(e));
    guard.onNavigate((r) => routes.push(r));
    const record = { id: '1', kind: 'blocked', appId: 'steam.exe', at: 'x', details: {} };
    listeners.get('guard://event')?.(record);
    listeners.get('guard://navigate')?.('/focus?start=25');
    expect(events).toEqual([record]);
    expect(routes).toEqual(['/focus?start=25']);
    await Promise.resolve();
    stop();
    expect(unlisten).toHaveBeenCalledTimes(1);
  });

  it('berhenti sebelum listener terpasang tetap melepasnya', async () => {
    const { call, listen, unlisten } = fakeTauri();
    const stop = createDesktopGuard(call, listen, true).onEvent(() => undefined);
    stop();
    await Promise.resolve();
    await Promise.resolve();
    expect(unlisten).toHaveBeenCalledTimes(1);
  });
});

describe('createDesktopBlockScreen', () => {
  const screen: BlockScreen = {
    appId: 'steam.exe',
    appName: 'Steam',
    reason: 'quota_exhausted',
    emergencyAllowed: true,
    windowTitle: null,
    sessionName: null,
    productiveMinutes: 0,
    requiredMinutes: 54,
    unlockMinutes: 25,
    waitSeconds: 30,
    grantMinutes: 5,
    maxPerDay: 2,
    day: '2026-12-20',
    killAt: null,
  };

  it('membaca isi, menerima perubahan, dan meneruskan aksi', async () => {
    const { call, listen, listeners } = fakeTauri({
      guard_block_state: screen,
      guard_emergency_unlock: true,
    });
    const block = createDesktopBlockScreen(call, listen, true);
    expect(await block.current()).toEqual(screen);
    const seen: BlockScreen[] = [];
    block.onChange((s) => seen.push(s));
    listeners.get('guard://block')?.(screen);
    expect(seen).toEqual([screen]);
    expect(await block.emergencyUnlock()).toBe(true);
    await block.openRoute('/focus?start=25');
    expect(call).toHaveBeenCalledWith('guard_open_route', { route: '/focus?start=25' });
    await block.close();
    expect(call).toHaveBeenCalledWith('guard_block_close');
  });

  it('jatah darurat habis → false', async () => {
    const { call, listen } = fakeTauri({ guard_emergency_unlock: false });
    expect(await createDesktopBlockScreen(call, listen, true).emergencyUnlock()).toBe(false);
  });
});
