import { KEEPALIVE_KEY, type NotificationPlanItem } from '@lazy-breaker/core';
import {
  createPlatform,
  type NotificationActionEvent,
  type PlannedNotification,
} from '@lazy-breaker/platform';
import type { LazyBreakerDb } from '@lazy-breaker/db';
import { configure, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from 'i18next';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp, TEST_USER } from '@/test/render-app';
import {
  finalPlan,
  MAX_PLANNED,
  paidRoute,
  snoozedCopy,
  toNotice,
  toPlannedNotification,
} from './lib/reminders';

configure({ asyncUtilTimeout: 6000 });

const t = i18n.getFixedT('id');
const NOW = new Date('2026-12-07T06:30:00+07:00');

function planItem(overrides: Partial<NotificationPlanItem> = {}): NotificationPlanItem {
  return {
    id: 11,
    occurrenceKey: 'e1:2026-12-07',
    kind: 'routine',
    channel: 'jadwal',
    title: 'Kuliah',
    offsetMinutes: 10,
    at: '2026-12-06T23:50:00.000Z',
    startsAt: '2026-12-07T00:00:00.000Z',
    durationMinutes: 120,
    actions: ['done', 'snooze', 'skip'],
    ...overrides,
  };
}

describe('teks pengingat', () => {
  it('event, sholat, langkah rangkaian, dan keepalive', () => {
    expect(toPlannedNotification(planItem(), t, 'id', 'Asia/Jakarta')).toMatchObject({
      title: 'Jadwal: Kuliah',
      body: expect.stringMatching(/^Mulai 10 menit lagi, pukul 07[.:]00$/) as unknown,
      data: { key: 'e1:2026-12-07' },
    });
    expect(
      toPlannedNotification(
        planItem({ occurrenceKey: 'prayer:dzuhur:2026-12-07', kind: 'prayer', offsetMinutes: 0 }),
        t,
        'id',
        'Asia/Jakarta',
      ),
    ).toMatchObject({
      title: 'Sholat: Dzuhur',
      body: expect.stringMatching(/07[.:]00/) as unknown,
    });
    expect(
      toPlannedNotification(
        planItem({ kind: 'step', durationMinutes: 15, nextTitle: 'Sarapan', offsetMinutes: 0 }),
        t,
        'id',
        'Asia/Jakarta',
      ).body,
    ).toBe('15 menit, berikutnya Sarapan');
    const keepalive = toPlannedNotification(
      planItem({ occurrenceKey: KEEPALIVE_KEY, kind: 'keepalive', actions: [] }),
      t,
      'id',
      'Asia/Jakarta',
    );
    expect(keepalive).toMatchObject({ title: 'Buka Lazybreaker', actions: [] });
  });

  it('uang dan tugas menyebut jenisnya, dan nominalnya bila pasti', () => {
    const bill = planItem({
      occurrenceKey: 'finance:bill:p1:2026-12-31',
      kind: 'finance_bill',
      channel: 'uang',
      title: 'Kos',
      offsetMinutes: 1440,
      startsAt: '2026-12-31T02:00:00.000Z',
      amount: 1_500_000,
    });
    const phone = (item: NotificationPlanItem) =>
      toPlannedNotification(item, t, 'id', 'Asia/Jakarta', { boardId: 'b1' });
    expect(phone(bill)).toMatchObject({
      title: 'Uang: bayar Kos besok',
      body: 'Rp1.500.000, jatuh tempo 31 Des',
      data: { amount: '1500000' },
    });
    // Tombol "Catat sudah dibayar" membawa pos dan nominalnya ke formulir.
    expect(paidRoute(phone(bill).data)).toBe('/finance/expense/new?pocket=p1&amount=1500000');
    expect(paidRoute({ key: 'finance:evening:2026-12-31' })).toBeNull();
    // Nama pos yang sudah memakai "Bayar" tidak diulang.
    expect(phone({ ...bill, title: 'Bayar listrik', offsetMinutes: 0 }).title).toBe(
      'Uang: bayar listrik hari ini',
    );
    expect(
      phone(planItem({ occurrenceKey: 'card:c1', kind: 'card', channel: 'tugas', title: 'Bab 2' })),
    ).toMatchObject({
      title: 'Tugas: Bab 2',
      data: { key: 'card:c1', href: '/focus/boards/b1?card=c1' },
    });
  });

  it('di halaman Pemberitahuan memakai jam dan tanggal, bukan "besok" atau "menit lagi"', () => {
    const list = (over: Partial<NotificationPlanItem>, extra = {}) =>
      toNotice(planItem(over), t, 'id', 'Asia/Jakarta', extra);
    expect(list({}, { place: 'Gedung C 204' })).toMatchObject({
      kind: 'schedule',
      title: 'Kuliah',
      body: expect.stringMatching(/^Mulai 07[.:]00 di Gedung C 204$/) as unknown,
      href: '/schedule/e1?date=2026-12-07',
    });
    expect(
      list({
        occurrenceKey: 'finance:bill:p1:2026-12-31',
        kind: 'finance_bill',
        title: 'Kos',
        offsetMinutes: 1440,
        startsAt: '2026-12-31T02:00:00.000Z',
      }),
    ).toMatchObject({ kind: 'money', title: 'Bayar Kos', body: 'Jatuh tempo 31 Des' });
    expect(list({ occurrenceKey: KEEPALIVE_KEY, kind: 'keepalive' })).toBeNull();
  });

  it('rencana dipotong ke batas alarm, keepalive tetap ikut, tunda punya id sendiri', () => {
    const base = toPlannedNotification(planItem(), t, 'id', 'Asia/Jakarta');
    const many = Array.from({ length: MAX_PLANNED + 50 }, (_, i) => ({
      ...base,
      id: i + 1,
      at: new Date(Date.parse(base.at) + i * 60_000).toISOString(),
    }));
    const keepalive = { ...base, id: 999_999, data: { key: KEEPALIVE_KEY } };
    const snooze = snoozedCopy(base, NOW);
    expect(snooze.id).not.toBe(base.id);
    expect(snooze.at).toBe(new Date(NOW.getTime() + 5 * 60_000).toISOString());
    const plan = finalPlan([...many, keepalive], [snooze]);
    expect(plan).toHaveLength(MAX_PLANNED);
    expect(plan.at(-1)?.data.key).toBe(KEEPALIVE_KEY);
  });
});

describe('sinkron pengingat', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    localStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  async function seedKuliah(db: LazyBreakerDb) {
    await db.rows('events').put({
      id: '0193a3b0-0000-7000-8000-00000000aaaa',
      user_id: TEST_USER,
      created_at: '2026-12-01T00:00:00.000Z',
      updated_at: '2026-12-01T00:00:00.000Z',
      deleted_at: null,
      kind: 'routine',
      title: 'Kuliah',
      description: null,
      category: 'kuliah',
      color: null,
      icon: null,
      timezone: 'Asia/Jakarta',
      start_date: '2026-12-07',
      start_time: '07:00:00',
      duration_minutes: 120,
      all_day: false,
      rrule: 'FREQ=WEEKLY;BYDAY=MO',
      until_date: null,
      anchor_event_id: null,
      anchor_offset_minutes: null,
      chain_order: null,
      priority: 3,
      guard_mode: 'focus',
      reminder_offsets: [10],
      location: null,
      is_active: true,
    });
  }

  it('memasang rencana saat izin ada, lalu Selesai dari notifikasi menyimpan check-in', async () => {
    const platform = createPlatform('android');
    let listener: ((e: NotificationActionEvent) => void) | undefined;
    const plans: PlannedNotification[][] = [];
    Object.assign(platform.notifications, {
      setup: vi.fn().mockResolvedValue(undefined),
      checkPermission: vi.fn().mockResolvedValue('granted'),
      checkExactAlarm: vi.fn().mockResolvedValue('granted'),
      replacePlan: vi.fn((items: PlannedNotification[]) => {
        plans.push(items);
        return Promise.resolve();
      }),
      onAction: (cb: (e: NotificationActionEvent) => void) => {
        // Beberapa komponen mendengarkan (pengingat & ruang tim): teruskan ke semuanya.
        const previous = listener;
        listener = previous
          ? (e) => {
              previous(e);
              cb(e);
            }
          : cb;
        return () => undefined;
      },
    });
    const { db } = await renderApp('/', { platform });
    await seedKuliah(db);

    await waitFor(() => {
      expect(plans.at(-1)?.some((p) => p.title === 'Jadwal: Kuliah')).toBe(true);
    });
    const kuliah = plans.at(-1)?.find((p) => p.data.key?.endsWith(':2026-12-07'));
    expect(kuliah).toMatchObject({ channel: 'jadwal', actions: ['done', 'snooze', 'skip'] });

    listener?.({ id: kuliah?.id ?? 0, action: 'done', data: kuliah?.data ?? {} });
    await waitFor(async () => {
      const checkins = await db.rows('checkins').toArray();
      expect(checkins).toMatchObject([{ status: 'done', occurrence_date: '2026-12-07' }]);
    });
    // Sudah di-check-in → pengingat kejadian itu hilang dari rencana berikutnya.
    await waitFor(() => {
      expect(plans.at(-1)?.some((p) => p.id === kuliah?.id)).toBe(false);
    });
  });

  it('Tunda memunculkan salinan 5 menit lagi', async () => {
    const platform = createPlatform('android');
    let listener: ((e: NotificationActionEvent) => void) | undefined;
    const plans: PlannedNotification[][] = [];
    Object.assign(platform.notifications, {
      setup: vi.fn().mockResolvedValue(undefined),
      checkPermission: vi.fn().mockResolvedValue('granted'),
      checkExactAlarm: vi.fn().mockResolvedValue('granted'),
      replacePlan: vi.fn((items: PlannedNotification[]) => {
        plans.push(items);
        return Promise.resolve();
      }),
      onAction: (cb: (e: NotificationActionEvent) => void) => {
        // Beberapa komponen mendengarkan (pengingat & ruang tim): teruskan ke semuanya.
        const previous = listener;
        listener = previous
          ? (e) => {
              previous(e);
              cb(e);
            }
          : cb;
        return () => undefined;
      },
    });
    const { db } = await renderApp('/', { platform });
    await seedKuliah(db);
    await waitFor(() => {
      expect(plans.at(-1)?.some((p) => p.title === 'Jadwal: Kuliah')).toBe(true);
    });
    const kuliah = plans.at(-1)?.find((p) => p.title === 'Jadwal: Kuliah');
    // Id yang tidak ada di rencana: yang sudah berbunyi memang sudah keluar dari sana.
    listener?.({
      id: 987,
      action: 'snooze',
      data: kuliah?.data ?? {},
      shown: { title: 'Jadwal: Kuliah', body: 'Mulai 10 menit lagi' },
    });
    const at = new Date(NOW.getTime() + 5 * 60_000).toISOString();
    await waitFor(() => {
      expect(plans.at(-1)?.some((p) => p.title === 'Jadwal: Kuliah' && p.at === at)).toBe(true);
    });
  });

  it('meminta izin lewat layar penjelasan', async () => {
    const user = userEvent.setup();
    const platform = createPlatform('android');
    let permission: PermissionState = 'prompt';
    const request = vi.fn(() => {
      permission = 'granted';
      return Promise.resolve(permission);
    });
    Object.assign(platform.notifications, {
      setup: vi.fn().mockResolvedValue(undefined),
      checkPermission: vi.fn(() => Promise.resolve(permission)),
      requestPermission: request,
      checkExactAlarm: vi.fn().mockResolvedValue('denied'),
      replacePlan: vi.fn().mockResolvedValue(undefined),
      onAction: () => () => undefined,
    });
    await renderApp('/settings/reminders', { platform });
    expect((await screen.findAllByText('Pengingat belum menyala'))[0]).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
    await user.click(await screen.findByRole('button', { name: 'Izinkan notifikasi' }));
    expect(request).toHaveBeenCalledOnce();
    expect(await screen.findByText('Pengingat bisa telat beberapa menit')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Buka pengaturan' })).toBeInTheDocument();
  });

  it('notifikasi yang diblokir menyebut langkah membukanya, bukan hanya bahwa ia mati', async () => {
    const platform = createPlatform('web');
    platform.notifications.checkPermission = () => Promise.resolve('denied');
    await renderApp('/settings/reminders', { platform });
    const status = await screen.findByRole('region', { name: 'Di perangkat ini' });
    expect(within(status).getByText('Notifikasi dimatikan untuk Lazybreaker')).toBeVisible();
    expect(
      within(within(status).getAllByRole('list')[1] as HTMLElement).getAllByRole('listitem'),
    ).toHaveLength(3);
  });

  it('kapan diingatkan dipilih di satu tempat: jadwal baru dan sholat', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/settings/reminders');
    const profile = await db.rows('profiles').get(TEST_USER);
    if (!profile) throw new Error('profil belum ada');
    // Tanpa kota tidak ada waktu sholat yang bisa diingatkan.
    expect(
      await screen.findByText('Pilih kota dulu supaya waktu sholat bisa dihitung.'),
    ).toBeVisible();
    await db.rows('profiles').put({ ...profile, latitude: -6.1754, longitude: 106.8272 });

    await user.selectOptions(
      screen.getByLabelText('Jadwal baru'),
      screen.getByRole('option', { name: /^30\smenit sebelumnya$/ }),
    );
    await user.selectOptions(
      await screen.findByLabelText('Sholat'),
      screen.getByRole('option', { name: /^5\smenit sebelumnya dan saat adzan$/ }),
    );
    await waitFor(async () =>
      expect((await db.rows('user_settings').get(TEST_USER))?.schedule).toMatchObject({
        defaultReminderOffsets: [30],
        prayer: { reminderOffsets: [5, 0] },
      }),
    );
  });
});
