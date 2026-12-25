import type { RowOf, SpaceRole } from '@lazy-breaker/core';
import { wakeupSettingsSchema } from '@lazy-breaker/core';
import type { LazyBreakerDb } from '@lazy-breaker/db';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { useActiveSpaceStore } from '@/features/spaces';
import { renderApp, TEST_USER } from '@/test/render-app';

const TEAM = '0193a000-0000-7000-8000-00000000aaaa';
const OTHER = '22222222-2222-4222-8222-222222222222';
const MEETING = '0193a000-0000-7000-8000-00000000bbbb';
const TS = '2026-12-01T00:00:00.000Z';
const sys = { created_at: TS, updated_at: TS, deleted_at: null };

afterEach(() => {
  useActiveSpaceStore.setState({ activeSpaceId: null });
});

function member(userId: string, role: SpaceRole, n: number): RowOf<'space_members'> {
  return {
    ...sys,
    id: `0193a000-0000-7000-8000-00000000000${String(n)}`,
    user_id: userId,
    space_id: TEAM,
    role,
    consented_at: TS,
    joined_at: TS,
  };
}

async function seed(db: LazyBreakerDb, role: SpaceRole) {
  await db.rows('spaces').put({
    ...sys,
    id: TEAM,
    user_id: OTHER,
    kind: 'team',
    name: 'Tim Skripsi',
    color: null,
    settings: {},
  });
  await db.rows('space_members').bulkPut([member(OTHER, 'owner', 1), member(TEST_USER, role, 2)]);
  const tomorrow = new Date(Date.now() + 24 * 3_600_000).toISOString().slice(0, 10);
  await db.rows('space_meetings').put({
    ...sys,
    id: MEETING,
    user_id: OTHER,
    space_id: TEAM,
    title: 'Rapat pekanan',
    timezone: 'Asia/Jakarta',
    start_date: tomorrow,
    start_time: '09:00:00',
    duration_minutes: 60,
    rrule: null,
    until_date: null,
    location: null,
    link: 'https://meet.example.com/a',
  });
}

const myAnswer = async (db: LazyBreakerDb) =>
  (await db.rows('space_meeting_replies').toArray()).find((r) => r.user_id === TEST_USER)?.answer;

describe('rapat tim', () => {
  it('Pembaca menjawab dan memasang alarm sendiri, tetapi tidak bisa mengubah rapat', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/schedule');
    await seed(db, 'viewer');
    await router.navigate(`/schedule/meeting/${MEETING}`);

    expect(await screen.findByRole('heading', { level: 1, name: 'Rapat pekanan' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Buka tautan rapat' })).toHaveAttribute(
      'href',
      'https://meet.example.com/a',
    );
    expect(screen.queryByRole('button', { name: 'Ubah rapat' })).toBeNull();

    const answer = screen.getByRole('group', { name: 'Kamu datang?' });
    await user.click(within(answer).getByRole('radio', { name: 'Mungkin' }));
    await waitFor(async () => expect(await myAnswer(db)).toBe('maybe'));

    const alarm = screen.getByRole('group', { name: 'Alarm untukku' });
    await user.click(within(alarm).getByRole('radio', { name: /^10\smnt sebelumnya$/ }));
    await waitFor(async () => {
      const row = await db.rows('user_settings').get(TEST_USER);
      expect(wakeupSettingsSchema.parse(row?.wakeup).meetingAlarms).toEqual({ [MEETING]: 10 });
    });

    await user.click(within(answer).getByRole('radio', { name: 'Tidak' }));
    await waitFor(async () => expect(await myAnswer(db)).toBe('no'));
    await waitFor(() => expect(screen.queryByRole('group', { name: 'Alarm untukku' })).toBeNull());
    expect(await db.rows('space_meeting_replies').count()).toBe(1);
  });

  it('Penyunting membuat rapat dan langsung tercatat datang; tautan aneh ditolak', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/schedule');
    await seed(db, 'editor');
    await router.navigate(`/schedule/meeting/new?space=${TEAM}`);

    await user.type(await screen.findByLabelText('Nama rapat'), 'Bahas desain');
    const link = screen.getByLabelText('Tautan (opsional)');
    await user.type(link, 'javascript:alert(1)');
    await user.click(screen.getByRole('button', { name: 'Buat rapat' }));
    expect(await screen.findByText(/Isi alamat web/)).toBeVisible();
    expect(await db.rows('space_meetings').count()).toBe(1);

    await user.clear(link);
    await user.click(screen.getByRole('button', { name: 'Buat rapat' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Bahas desain' })).toBeVisible();
    expect(await myAnswer(db)).toBe('yes');
  });

  it('Pembaca tidak bisa membuka formulir rapat', async () => {
    const { db, router } = await renderApp('/schedule');
    await seed(db, 'viewer');
    await router.navigate(`/schedule/meeting/new?space=${TEAM}`);
    expect(await screen.findByText('Rapat tidak ditemukan')).toBeVisible();
  });
});
