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
      largeIcon: 'ic_notice_schedule',
      extra: { key: 'e1:2026-12-07' },
      schedule: { allowWhileIdle: true },
    });
    expect(n.schedule?.at?.toISOString()).toBe(item.at);
    expect(toLocalNotification({ ...item, actions: [] }).actionTypeId).toBeUndefined();
    expect(toLocalNotification({ ...item, channel: 'tugas', actions: ['finish'] })).toMatchObject({
      actionTypeId: 'lb-task',
      largeIcon: 'ic_notice_task',
    });
    expect(toLocalNotification({ ...item, channel: 'uang', actions: ['paid'] })).toMatchObject({
      actionTypeId: 'lb-bill',
      largeIcon: 'ic_notice_money',
    });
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
    const alsoSeen: unknown[] = [];
    const off = port.onAction((e) => seen.push(e));
    const offOther = port.onAction((e) => alsoSeen.push(e));
    // Ketukan yang membuka aplikasi hanya sampai ke pendengar native pertama, jadi cukup satu.
    expect(plugin.addListener).toHaveBeenCalledOnce();
    const shown = { title: 'Mandi', body: '15 menit' };
    listener?.({ actionId: 'done', notification: { id: 42, extra: { key: 'k' }, ...shown } });
    listener?.({ actionId: 'tap', notification: { id: 7, extra: null, ...shown } });
    expect(seen).toEqual([
      { id: 42, action: 'done', data: { key: 'k' }, shown },
      { id: 7, action: 'tap', data: {}, shown },
    ]);
    expect(alsoSeen).toEqual(seen);
    off();
    await Promise.resolve();
    expect(handle.remove).not.toHaveBeenCalled();
    offOther();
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

describe('adapter web di Chrome Android (konstruktor ditolak)', () => {
  it('menampilkan lewat service worker dan meneruskan ketukan', async () => {
    const ThrowingNotification = Object.assign(
      function ThrowingNotification() {
        throw new TypeError('Illegal constructor');
      },
      { permission: 'granted' },
    );
    const showNotification = vi.fn().mockResolvedValue(undefined);
    const registration = { showNotification };
    const listeners: ((event: { data: unknown }) => void)[] = [];
    const serviceWorker = {
      getRegistration: vi.fn().mockResolvedValue(undefined),
      register: vi.fn().mockResolvedValue(registration),
      ready: Promise.resolve(registration),
      addEventListener: (_: string, cb: (event: { data: unknown }) => void) => listeners.push(cb),
    };
    vi.stubGlobal('Notification', ThrowingNotification);
    vi.stubGlobal('navigator', { serviceWorker });

    const port = createWebNotifications(() => 0, { serviceWorkerUrl: '/sw-test.js' });
    const taps: unknown[] = [];
    port.onAction((event) => taps.push(event));
    await port.showNow({
      id: 5,
      channel: 'ruang',
      title: 'Ruang tim',
      body: 'Halo',
      data: { a: 'b' },
    });
    await vi.waitFor(() => expect(showNotification).toHaveBeenCalled());

    expect(serviceWorker.register).toHaveBeenCalledWith('/sw-test.js');
    expect(showNotification).toHaveBeenCalledWith('Ruang tim', {
      body: 'Halo',
      tag: '5',
      data: { id: 5, data: { a: 'b' } },
    });
    for (const cb of listeners)
      cb({ data: { type: 'lb-notification-tap', id: 5, data: { a: 'b' } } });
    for (const cb of listeners) cb({ data: { type: 'lain' } });
    expect(taps).toEqual([{ id: 5, action: 'tap', data: { a: 'b' } }]);
    vi.unstubAllGlobals();
  });
});

describe('adapter web saat service worker aplikasi sudah terpasang', () => {
  it('memakainya, tidak menggantinya dengan service worker notifikasi', async () => {
    const showNotification = vi.fn().mockResolvedValue(undefined);
    const registration = { showNotification };
    const register = vi.fn();
    vi.stubGlobal(
      'Notification',
      Object.assign(
        function ThrowingNotification() {
          throw new TypeError('Illegal constructor');
        },
        { permission: 'granted' },
      ),
    );
    vi.stubGlobal('navigator', {
      serviceWorker: {
        getRegistration: () => Promise.resolve(registration),
        register,
        ready: Promise.resolve(registration),
        addEventListener: vi.fn(),
      },
    });
    await createWebNotifications(() => 0).showNow({
      id: 6,
      channel: 'jadwal',
      title: 'Kuliah',
      body: '08.00',
      data: {},
    });
    await vi.waitFor(() => expect(showNotification).toHaveBeenCalledOnce());
    expect(register).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe('showNow (notifikasi ruang tim, 11 §4)', () => {
  const instant = {
    id: 7,
    channel: 'ruang' as const,
    title: 'Ruang tim',
    body: 'Rina menugaskan "Bab 2" kepadamu',
    data: { spaceId: 's1' },
  };

  it('Android: langsung tampil di channel ruang tanpa jadwal', async () => {
    const plugin = { schedule: vi.fn().mockResolvedValue({ notifications: [] }) };
    await createAndroidNotifications(plugin as never).showNow(instant);
    expect(plugin.schedule).toHaveBeenCalledWith({
      notifications: [
        {
          id: 7,
          title: 'Ruang tim',
          body: instant.body,
          channelId: 'ruang',
          largeIcon: 'ic_notice_team',
          extra: { spaceId: 's1' },
          autoCancel: true,
        },
      ],
    });
  });

  it('Windows: toast lewat perintah notifications_show_now', async () => {
    const call = vi.fn().mockResolvedValue(undefined);
    await createDesktopNotifications(call).showNow(instant);
    expect(call).toHaveBeenCalledWith('notifications_show_now', {
      title: 'Ruang tim',
      body: instant.body,
    });
  });

  it('web: tampil bila izin sudah diberikan, diam bila belum', async () => {
    const shown: string[] = [];
    class FakeNotification {
      static permission = 'granted';
      onclick: (() => void) | null = null;
      constructor(title: string) {
        shown.push(title);
      }
    }
    vi.stubGlobal('Notification', FakeNotification);
    const port = createWebNotifications();
    await port.showNow(instant);
    FakeNotification.permission = 'default';
    await port.showNow({ ...instant, id: 8 });
    expect(shown).toEqual(['Ruang tim']);
    vi.unstubAllGlobals();
  });
});
