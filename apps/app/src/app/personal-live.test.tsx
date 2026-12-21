import type { RowOf } from '@lazy-breaker/core';
import { waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp, TEST_USER } from '@/test/render-app';

// Realtime Ruang Pribadi (About #153). Di tes sync berkala dimatikan (syncIntervalMs 0), jadi
// baris dari perangkat lain hanya sampai bila bel Realtime memicu sync.
const TS = '2026-12-07T00:00:00.000Z';

function eventFromPhone(): RowOf<'events'> {
  return {
    id: '0193a3b0-0000-7000-8000-00000000e001',
    user_id: TEST_USER,
    created_at: TS,
    updated_at: TS,
    deleted_at: null,
    kind: 'routine',
    title: 'Rapat dari HP',
    description: null,
    category: 'kuliah',
    color: null,
    icon: null,
    timezone: 'Asia/Jakarta',
    start_date: '2026-12-07',
    start_time: '07:00:00',
    duration_minutes: 60,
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
  };
}

describe('Realtime Ruang Pribadi', () => {
  it('perubahan dari perangkat lain langsung ditarik saat bel berbunyi', async () => {
    const app = await renderApp('/');
    await waitFor(() => expect(app.realtime.watchingOwn(TEST_USER)).toBe(true));

    const fromPhone = eventFromPhone();
    app.gateway.serverWrite('events', fromPhone);
    expect(await app.db.rows('events').get(fromPhone.id)).toBeUndefined();

    app.realtime.emitOwnChange(TEST_USER);
    await waitFor(
      async () =>
        expect((await app.db.rows('events').get(fromPhone.id))?.title).toBe('Rapat dari HP'),
      { timeout: 3_000 },
    );
  });

  it('tidak berlangganan saat offline', async () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    try {
      const app = await renderApp('/');
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(app.realtime.watchingOwn(TEST_USER)).toBe(false);
    } finally {
      Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    }
  });
});
