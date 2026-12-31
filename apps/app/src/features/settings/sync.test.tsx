import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { enqueue, type LazyBreakerDb } from '@lazy-breaker/db';
import { renderApp, TEST_SPACE, TEST_USER } from '@/test/render-app';

const TS = '2026-12-01T00:00:00.000Z';

const BOARD = {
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
};

describe('Pengaturan › Akun & data', () => {
  it('menyebut sudah tersimpan dan kapan, dan bisa diperbarui sendiri', async () => {
    const { gateway, db } = await renderApp('/settings/account');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Akun & data' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Semua tersimpan di akunmu')).toBeInTheDocument();
    expect(
      screen.getByText(/^Diperbarui baru saja\. Sama di semua perangkatmu/),
    ).toBeInTheDocument();
    // Perubahan lokal yang belum terkirim; tombol harus mengirimnya.
    await db.rows('boards').put(BOARD);
    await enqueue(db, 'boards', 'b9', Date.parse(TS));
    await userEvent.click(screen.getByRole('button', { name: 'Perbarui' }));
    await waitFor(() => expect(gateway.get('boards', 'b9')?.title).toBe('Manual'));
  });

  // Keadaannya juga tertulis di kepala halaman; yang diperiksa rinciannya.
  const status = async () => within(await screen.findByRole('region', { name: 'Data' }));

  it('tanpa internet: menunggu, menghitung yang belum terkirim, dan tanpa tombol percuma', async () => {
    const { gateway, db } = await renderApp('/settings/account');
    expect(await screen.findByText('Semua tersimpan di akunmu')).toBeInTheDocument();
    gateway.setOnline(false);
    await db.rows('boards').put(BOARD);
    await enqueue(db, 'boards', 'b9', Date.parse(TS));
    await userEvent.click(screen.getByRole('button', { name: 'Perbarui' }));
    expect(await (await status()).findByText('Menunggu internet')).toBeInTheDocument();
    expect(
      screen.getByText('1 perubahan aman di perangkat ini dan dikirim saat internet kembali.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Perbarui' })).toBeNull();
  });

  it('server sedang bermasalah: yang belum terkirim disebut akan dicoba lagi', async () => {
    const { gateway, db } = await renderApp('/settings/account');
    expect(await screen.findByText('Semua tersimpan di akunmu')).toBeInTheDocument();
    await db.rows('boards').put(BOARD);
    await enqueue(db, 'boards', 'b9', Date.parse(TS));
    gateway.failTransientOnce();
    await userEvent.click(screen.getByRole('button', { name: 'Perbarui' }));
    expect(await (await status()).findByText('Sebagian belum terkirim')).toBeInTheDocument();
  });

  const reject = (db: LazyBreakerDb, code: string, payload: Record<string, unknown>) =>
    db.outbox_dead.add({
      table: 'boards',
      rowId: 'b1',
      payload,
      code,
      message: 'new row violates row-level security policy',
      failedAt: TS,
    });

  it('yang ditolak menyebut apa dan kenapa; "Coba lagi" mengembalikannya ke antrean', async () => {
    const { db, gateway } = await renderApp('/settings/account');
    expect(await screen.findByText('Semua tersimpan di akunmu')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Perlu diperiksa' })).toBeNull();
    gateway.setOnline(false);
    await reject(db, '42501', { title: 'Papan Kuliah' });

    const list = await screen.findByRole('list', { name: 'Perlu diperiksa' });
    expect(within(list).getByText('Papan tugas "Papan Kuliah"')).toBeInTheDocument();
    expect(within(list).getByText(/kamu tidak punya izin mengubahnya/)).toBeInTheDocument();
    await userEvent.click(
      within(list).getByRole('button', { name: 'Coba lagi Papan tugas "Papan Kuliah"' }),
    );

    await waitFor(async () => expect(await db.outbox_dead.count()).toBe(0));
    expect((await db.outbox.toArray()).some((e) => e.rowId === 'b1')).toBe(true);
  });

  it('Buang selalu bertanya dulu, karena tidak bisa diurungkan', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/settings/account');
    await reject(db, '23514', {});
    // Tanpa nama pun jenis datanya tetap disebut.
    const discard = await screen.findByRole('button', { name: 'Buang Papan tugas' });
    await user.click(discard);
    const ask = await screen.findByRole('alertdialog', { name: 'Buang perubahan ini?' });
    await user.click(within(ask).getByRole('button', { name: 'Batal' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(await db.outbox_dead.count()).toBe(1);

    await user.click(discard);
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Buang' }),
    );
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
