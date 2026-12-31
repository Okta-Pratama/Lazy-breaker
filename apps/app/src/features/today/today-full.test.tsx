import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp, TEST_USER } from '@/test/render-app';

const TEAM = '0193a000-0000-7000-8000-00000000aaaa';
const MEETING = '0193a000-0000-7000-8000-00000000bbbb';
const BOOK = '0193a000-0000-7000-8000-00000000cccc';
const TS = '2026-12-01T00:00:00.000Z';
const sys = { user_id: TEST_USER, created_at: TS, updated_at: TS, deleted_at: null };

describe('Hari Ini versi lengkap (About #181)', () => {
  it('bagian yang kosong tidak ditampilkan', async () => {
    const user = userEvent.setup();
    await renderApp('/');
    await user.click(await screen.findByRole('button', { name: 'Tutup panduan Mulai dari sini' }));
    expect(await screen.findByRole('region', { name: 'Ringkasan' })).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Terakhir dibuka' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Catat uang keluar' })).toBeNull();
    expect(screen.queryByText('Alarm berikutnya')).toBeNull();
  });

  it('rapat yang berjalan membuka tautannya; bacaan terakhir dan alarm rapat ikut tampil', async () => {
    const { db } = await renderApp('/');
    const settings = await db.rows('user_settings').get(TEST_USER);
    if (!settings) throw new Error('settings belum ada');
    await db.rows('spaces').put({
      ...sys,
      id: TEAM,
      kind: 'team',
      name: 'Tim Skripsi',
      color: null,
      settings: {},
    });
    // Harian, mulai 10 menit lalu: sedang berjalan sekarang dan berbunyi lagi besok.
    const start = new Date(Date.now() - 10 * 60_000).toISOString();
    await db.rows('space_meetings').put({
      ...sys,
      id: MEETING,
      space_id: TEAM,
      title: 'Rapat kilat',
      timezone: 'UTC',
      start_date: start.slice(0, 10),
      start_time: `${start.slice(11, 16)}:00`,
      duration_minutes: 60,
      rrule: 'FREQ=DAILY;INTERVAL=1',
      until_date: null,
      location: null,
      link: 'https://meet.example.com/a',
    });
    await db
      .rows('user_settings')
      .put({ ...settings, wakeup: { meetingAlarms: { [MEETING]: 10 } } });
    await db.rows('books').put({
      ...sys,
      id: BOOK,
      title: 'Basis Data',
      author: null,
      language: 'id',
      format: 'pdf',
      source: 'catalog',
      catalog_id: BOOK,
      file_path: 'catalog/a.pdf',
      cover_path: null,
      file_size_bytes: null,
      total_pages: null,
    });
    await db.rows('reading_progress').put({
      ...sys,
      id: BOOK,
      book_id: BOOK,
      device_id: null,
      location: null,
      percent: 42,
      last_read_at: TS,
      finished_at: null,
    });

    expect(await screen.findByRole('heading', { name: 'Rapat kilat' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Buka tautan rapat' })).toHaveAttribute(
      'href',
      'https://meet.example.com/a',
    );
    const resume = await screen.findByRole('region', { name: 'Terakhir dibuka' });
    expect(within(resume).getByRole('link', { name: 'Basis Data' })).toHaveAttribute(
      'href',
      `/books/${BOOK}/read`,
    );
    expect(await screen.findByText('Alarm berikutnya')).toBeVisible();
  });
});
