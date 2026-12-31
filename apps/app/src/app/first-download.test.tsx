import { enqueue } from '@lazy-breaker/db';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderApp, TEST_SPACE, TEST_USER } from '@/test/render-app';

// About #199: di perangkat baru layar menunggu sampai semua data ada, dan perubahan pengguna
// dikirim segera, tidak menunggu putaran 30 detik.
const TODAY = { level: 1, name: /^Hari Ini/ };

describe('perangkat baru', () => {
  it('menunggu sampai semua tabel selesai, baru menampilkan Hari Ini', async () => {
    let release: () => void = () => undefined;
    await renderApp('/', {
      firstDownload: true,
      setupGateway: (gateway) => {
        const original = gateway.pullSince.bind(gateway);
        const gate = new Promise<void>((resolve) => {
          release = resolve;
        });
        gateway.pullSince = async (table, ...rest) => {
          if (table === 'finance_expenses') await gate;
          return original(table, ...rest);
        };
      },
    });
    expect(await screen.findByText('Menyiapkan data akunmu…')).toBeVisible();
    expect(screen.queryByRole('heading', TODAY)).not.toBeInTheDocument();

    release();
    expect(await screen.findByRole('heading', TODAY)).toBeInTheDocument();
  });

  it('internet terputus di tengah jalan: bisa coba lagi, atau dibuka dulu', async () => {
    const { gateway } = await renderApp('/', {
      firstDownload: true,
      setupGateway: (g) => g.setOnline(false),
    });
    expect(
      await screen.findByRole('heading', { name: 'Datamu belum lengkap di perangkat ini' }),
    ).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Buka dulu saja' }));
    expect(await screen.findByRole('heading', TODAY)).toBeInTheDocument();
    gateway.setOnline(true);
  });

  it('server menolak satu tabel: yang disebut servernya, bukan internet pengguna', async () => {
    await renderApp('/', {
      firstDownload: true,
      setupGateway: (g) => {
        const original = g.pullSince.bind(g);
        g.pullSince = async (table, ...rest) => {
          if (table === 'notebooks') throw new Error('Could not find the table');
          return original(table, ...rest);
        };
      },
    });
    expect(await screen.findByText(/Ada kendala di server kami/)).toBeVisible();
    expect(screen.queryByText(/Internet terputus/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Buka dulu saja' })).toBeVisible();
  });

  it('coba lagi setelah internet kembali membuka aplikasinya', async () => {
    const { gateway } = await renderApp('/', {
      firstDownload: true,
      setupGateway: (g) => g.setOnline(false),
    });
    const retry = await screen.findByRole('button', { name: 'Coba lagi' });
    gateway.setOnline(true);
    await userEvent.click(retry);
    expect(await screen.findByRole('heading', TODAY)).toBeInTheDocument();
  });

  it('perangkat yang datanya sudah lengkap langsung terbuka walau tanpa internet', async () => {
    await renderApp('/', { setupGateway: (g) => g.setOnline(false) });
    expect(await screen.findByRole('heading', TODAY)).toBeInTheDocument();
  });
});

describe('perubahan dikirim segera', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const board = () => ({
    id: crypto.randomUUID(),
    user_id: TEST_USER,
    space_id: TEST_SPACE,
    title: 'Dari HP',
    description: null,
    color: null,
    position: 0,
    is_archived: false,
    created_at: '2026-12-26T00:00:00.000Z',
    updated_at: '2026-12-26T00:00:00.000Z',
    deleted_at: null,
  });

  it('saat aplikasi ditinggalkan, yang belum terkirim langsung dikirim', async () => {
    const { db, gateway, realtime } = await renderApp('/', { autoSync: true });
    await screen.findByRole('heading', TODAY);
    await waitFor(async () => expect(await db.outbox.count()).toBe(0));
    const row = board();
    await db.transaction('rw', [db.rows('boards'), db.outbox], async () => {
      await db.rows('boards').put(row);
      await enqueue(db, 'boards', row.id, Date.now());
    });
    expect(gateway.get('boards', row.id)).toBeUndefined();

    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    fireEvent(document, new Event('visibilitychange'));
    await waitFor(() => expect(gateway.get('boards', row.id)).toBeDefined());

    // Bel untuk kiriman sendiri tidak memicu unduhan; bel dari perangkat lain tetap.
    const pull = vi.spyOn(gateway, 'pullSince');
    await new Promise((resolve) => setTimeout(resolve, 50));
    pull.mockClear();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      realtime.emitOwnChange(TEST_USER, { table: 'boards', id: row.id });
      vi.advanceTimersByTime(5_000);
      expect(pull).not.toHaveBeenCalled();
      realtime.emitOwnChange(TEST_USER, { table: 'boards', id: crypto.randomUUID() });
      vi.advanceTimersByTime(5_000);
    } finally {
      vi.useRealTimers();
    }
    await waitFor(() => expect(pull).toHaveBeenCalled());
  });
});
