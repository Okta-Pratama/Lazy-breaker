import { describe, expect, it, vi } from 'vitest';
import { createAndroidNotifications, toLocalNotification } from './adapters/android/notifications';
import { createDesktopNotifications, toDesktopItem } from './adapters/desktop/notifications';
import { createWebNotifications } from './adapters/web/notifications';
import type { PlannedNotification } from './ports';

const item: PlannedNotification = {
  id: 42,
  channel: 'rangkaian',
  title: 'Mandi',
  body: '15 menit · berikutnya Sarapan',
  at: '2026-12-07T00:00:00.000Z',
  actions: ['done', 'snooze', 'skip'],
  data: { key: 'e1:2026-12-07' },
};

describe('adapter Android', () => {
  it('memetakan ke LocalNotificationSchema dengan channel, aksi, dan allowWhileIdle', () => {
    const n = toLocalNotification(item);
    expect(n).toMatchObject({
      id: 42,
      channelId: 'rangkaian',
      actionTypeId: 'lb-reminder',
      extra: { key: 'e1:2026-12-07' },
      schedule: { allowWhileIdle: true },
    });
    expect(n.schedule?.at?.toISOString()).toBe(item.at);
    expect(toLocalNotification({ ...item, actions: [] }).actionTypeId).toBeUndefined();
  });

  it('replacePlan membatalkan yang tertunda lalu menjadwalkan ulang', async () => {
    const plugin = {
      getPending: vi.fn().mockResolvedValue({ notifications: [{ id: 1 }, { id: 2 }] }),
      cancel: vi.fn().mockResolvedValue(undefined),
      schedule: vi.fn().mockResolvedValue({ notifications: [] }),
    };
    const port = createAndroidNotifications(plugin as never);
    await port.replacePlan([item]);
    expect(plugin.cancel).toHaveBeenCalledWith({ notifications: [{ id: 1 }, { id: 2 }] });
    expect(plugin.schedule).toHaveBeenCalledWith({ notifications: [toLocalNotification(item)] });
  });

  it('onAction meneruskan aksi tombol dan tap', async () => {
    let listener: ((e: unknown) => void) | undefined;
    const handle = { remove: vi.fn().mockResolvedValue(undefined) };
    const plugin = {
      addListener: vi.fn((_name: string, cb: (e: unknown) => void) => {
        listener = cb;
        return Promise.resolve(handle);
      }),
    };
    const port = createAndroidNotifications(plugin as never);
    const seen: unknown[] = [];
    const off = port.onAction((e) => seen.push(e));
    await Promise.resolve();
    listener?.({ actionId: 'done', notification: { id: 42, extra: { key: 'k' } } });
    listener?.({ actionId: 'tap', notification: { id: 7, extra: null } });
    expect(seen).toEqual([
      { id: 42, action: 'done', data: { key: 'k' } },
      { id: 7, action: 'tap', data: {} },
    ]);
    off();
    await Promise.resolve();
    expect(handle.remove).toHaveBeenCalled();
  });
});

describe('adapter Windows', () => {
  it('mengirim rencana ke scheduler.rs dengan waktu milidetik', async () => {
    const call = vi.fn().mockResolvedValue(undefined);
    const port = createDesktopNotifications(call);
    await port.replacePlan([item, { ...item, id: 9, at: 'bukan tanggal' }]);
    expect(call).toHaveBeenCalledWith('notifications_replace_plan', {
      items: [{ id: 42, title: 'Mandi', body: item.body, atMs: Date.parse(item.at) }],
    });
    expect(toDesktopItem({ ...item, at: 'x' })).toBeNull();
    await port.cancelAll();
    expect(call).toHaveBeenLastCalledWith('notifications_cancel_all');
  });
});

describe('adapter web', () => {
  it('menampilkan notifikasi pada waktunya selama tab terbuka', async () => {
    vi.useFakeTimers();
    const shown: string[] = [];
    class FakeNotification {
      static permission = 'granted';
      onclick: (() => void) | null = null;
      constructor(title: string) {
        shown.push(title);
      }
    }
    vi.stubGlobal('Notification', FakeNotification);
    const now = Date.parse(item.at) - 60_000;
    const port = createWebNotifications(() => now);
    await port.replacePlan([item, { ...item, id: 1, at: '2020-01-01T00:00:00Z' }]);
    vi.advanceTimersByTime(59_000);
    expect(shown).toEqual([]);
    vi.advanceTimersByTime(1_000);
    expect(shown).toEqual(['Mandi']);
    expect(await port.checkPermission()).toBe('granted');
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });
});
