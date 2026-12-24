import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { enqueue } from '@lazy-breaker/db';
import { renderApp, TEST_SPACE, TEST_USER } from '@/test/render-app';

const TS = '2026-12-01T00:00:00.000Z';

describe('Pengaturan › Sinkronisasi', () => {
  it('menampilkan status, waktu sync terakhir, dan tombol sinkron manual', async () => {
    const { gateway, db } = await renderApp('/settings/sync');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Data dan sinkron' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Tersinkron')).toBeInTheDocument();
    expect(screen.getByText(/Terakhir sinkron/)).toBeInTheDocument();
    // Perubahan lokal yang belum terkirim; tombol harus mengirimnya.
    await db.rows('boards').put({
      id: 'b9',
      user_id: TEST_USER,
      title: 'Manual',
      description: null,
      color: null,
      position: 0,
      is_archived: false,
      space_id: TEST_SPACE,
      created_at: TS,
      updated_at: TS,
      deleted_at: null,
    });
    await enqueue(db, 'boards', 'b9', Date.parse(TS));
    await userEvent.click(screen.getByRole('button', { name: 'Sinkronkan sekarang' }));
    await waitFor(() => expect(gateway.get('boards', 'b9')?.title).toBe('Manual'));
  });

  it('antrean gagal: pesan ramah, lalu "Coba lagi" mengembalikannya ke antrean', async () => {
    const { db, gateway } = await renderApp('/settings/sync');
    gateway.setOnline(false);
    await db.outbox_dead.add({
      table: 'boards',
      rowId: 'b1',
      payload: { title: 'Papan Kuliah' },
      code: '42501',
      message: 'new row violates row-level security policy',
      failedAt: TS,
    });

    const list = await screen.findByRole('list', { name: 'Perubahan yang ditolak server' });
    expect(within(list).getByText(/Server menolak perubahan ini/)).toBeInTheDocument();
    await userEvent.click(within(list).getByRole('button', { name: 'Coba lagi' }));

    await waitFor(async () => expect(await db.outbox_dead.count()).toBe(0));
    expect((await db.outbox.toArray()).some((e) => e.rowId === 'b1')).toBe(true);
  });

  it('"Buang perubahan" menghapus entri gagal', async () => {
    const { db } = await renderApp('/settings/sync');
    await db.outbox_dead.add({
      table: 'boards',
      rowId: 'b2',
      payload: {},
      code: '23514',
      message: 'check violation',
      failedAt: TS,
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Buang perubahan' }));
    await waitFor(async () => expect(await db.outbox_dead.count()).toBe(0));
  });
});

describe('banner offline', () => {
  it('muncul saat sync gagal karena offline, dan hilang setelah online lagi', async () => {
    const { gateway } = await renderApp('/');
    await screen.findByRole('heading', { level: 1, name: /^Hari Ini/ });
    gateway.setOnline(false);
    await act(async () => {
      window.dispatchEvent(new Event('offline'));
      window.dispatchEvent(new Event('online')); // pemicu sync; gateway masih offline
      await Promise.resolve();
    });
    expect(await screen.findByRole('status', { name: 'Status koneksi' })).toHaveTextContent(
      'Offline. Perubahan tersimpan di perangkat dan dikirim saat online.',
    );

    gateway.setOnline(true);
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    await waitFor(() =>
      expect(screen.queryByRole('status', { name: 'Status koneksi' })).not.toBeInTheDocument(),
    );
  });
});
