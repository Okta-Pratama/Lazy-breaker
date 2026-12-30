import { createPlatform, type PlatformKind } from '@lazy-breaker/platform';
import { renderApp } from '@/test/render-app';
import { act, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from './layout/AppShell';
import { createQueryClient } from './query-client';
import { Providers } from './Providers';
import { RouteErrorFallback } from './RouteErrorFallback';
import { useUiStore } from './stores/ui-store';

// Excalidraw asli tidak bisa dimuat di jsdom; tes ini hanya memeriksa kerangka rute.
vi.mock('@excalidraw/excalidraw/index.css', () => ({}));
vi.mock('@excalidraw/excalidraw', () => ({}));

function renderAt(path: string, kind: PlatformKind = 'web') {
  return renderApp(path, { kind });
}

/** Sidebar dan bottom nav sama-sama ada di DOM (CSS yang menyembunyikan salah satunya). */
function mainNav(name = 'Navigasi utama'): HTMLElement {
  const [nav] = screen.getAllByRole('navigation', { name });
  if (!nav) throw new Error('navigasi utama tidak ditemukan');
  return nav;
}

afterEach(() => {
  vi.restoreAllMocks();
  act(() => useUiStore.getState().setLanguage('id'));
});

describe('fitur khusus Android di aplikasi Windows', () => {
  it('Alarm & Kunci tanpa badge, dan tidak ada menu Wake Up terpisah', async () => {
    await renderAt('/', 'desktop');
    await screen.findByRole('heading', { level: 1, name: /^Hari Ini/ });
    const nav = mainNav();
    expect(within(nav).getByRole('link', { name: /Alarm & Kunci/ })).not.toHaveTextContent(
      'Aplikasi',
    );
    expect(within(nav).queryByRole('link', { name: /Wake Up/ })).toBeNull();
  });

  it('alarm di Windows: bisa diatur, dan disebut bekerjanya di HP Android (08 §9)', async () => {
    await renderAt('/wakeup', 'desktop');
    expect(
      await screen.findByRole('complementary', { name: 'Alarm dan senyap bekerja di HP Android' }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Tambah alarm' })).toBeInTheDocument();
    expect(screen.queryByText(/browser/)).not.toBeInTheDocument();
  });
});

describe('alarm di web', () => {
  it('alamat lama membuka Alarm & Kunci, lengkap dengan alarmnya', async () => {
    await renderAt('/wakeup');
    expect(
      await screen.findByRole('complementary', {
        name: 'Alarm dan kunci berjalan di aplikasi Lazybreaker',
      }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Tambah alarm' })).toBeInTheDocument();
    expect(within(mainNav()).getByRole('link', { name: /Alarm & Kunci/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
});

describe('error di rute layar penuh', () => {
  it('tetap memberi jalan kembali ke Hari Ini walau navigasi tersembunyi', async () => {
    const Boom = () => {
      throw new Error('reader rusak');
    };
    const router = createMemoryRouter(
      [
        {
          path: '/',
          element: <AppShell />,
          errorElement: <RouteErrorFallback />,
          children: [
            {
              errorElement: <RouteErrorFallback />,
              children: [{ path: 'boom', handle: { fullscreen: true }, Component: Boom }],
            },
          ],
        },
      ],
      { initialEntries: ['/boom'] },
    );
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <Providers platform={createPlatform('web')} queryClient={createQueryClient()}>
        <RouterProvider router={router} />
      </Providers>,
    );
    expect(await screen.findByRole('link', { name: 'Kembali ke Hari Ini' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(screen.queryAllByRole('navigation', { name: 'Navigasi utama' })).toHaveLength(0);
  });
});

describe('AppShell dan rute', () => {
  it('membuka Hari Ini di / dengan navigasi ke Produktif', async () => {
    await renderAt('/');
    expect(await screen.findByRole('heading', { level: 1, name: /^Hari Ini/ })).toBeInTheDocument();
    expect(within(mainNav()).getByRole('link', { name: /Produktif/ })).toHaveAttribute(
      'href',
      '/focus',
    );
  });

  it('menandai item nav yang aktif dengan aria-current', async () => {
    await renderAt('/schedule');
    await screen.findByRole('heading', { level: 1, name: 'Produktif' });
    const nav = mainNav();
    // Halamannya sendiri adalah bagian Jadwal; menu induknya hanya ikut menyala.
    expect(within(nav).getByRole('link', { name: 'Jadwal' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Produktif' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('menyembunyikan navigasi di reader (layar penuh)', async () => {
    await renderAt('/books/abc/read');
    expect(await screen.findByRole('heading', { level: 1, name: 'Pembaca' })).toBeInTheDocument();
    expect(screen.queryAllByRole('navigation', { name: 'Navigasi utama' })).toHaveLength(0);
    expect(screen.getByRole('link', { name: 'Kembali' })).toHaveAttribute(
      'href',
      '/focus?view=books',
    );
  });

  it('menyembunyikan navigasi di editor whiteboard (layar penuh)', async () => {
    await renderAt('/workspace/xyz');
    await screen.findByRole('heading', { name: 'Papan tulis tidak ditemukan' });
    expect(screen.queryAllByRole('navigation', { name: 'Navigasi utama' })).toHaveLength(0);
  });

  it('menampilkan halaman tidak ditemukan untuk rute asing', async () => {
    await renderAt('/tidak-ada');
    expect(
      await screen.findByRole('heading', { name: 'Halaman tidak ditemukan' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Kembali ke Hari Ini' })).toHaveAttribute('href', '/');
  });

  it('menandai Alarm & Kunci sebagai khusus aplikasi di web', async () => {
    await renderAt('/guard');
    expect(
      await screen.findByRole('complementary', {
        name: 'Alarm dan kunci berjalan di aplikasi Lazybreaker',
      }),
    ).toBeInTheDocument();
    const nav = mainNav();
    expect(within(nav).getByRole('link', { name: /Alarm & Kunci/ })).toHaveTextContent('Aplikasi');
  });

  it('mengganti label navigasi saat bahasa diubah ke English', async () => {
    await renderAt('/');
    await screen.findByRole('heading', { level: 1, name: /^Hari Ini/ });
    act(() => useUiStore.getState().setLanguage('en'));
    await screen.findAllByRole('navigation', { name: 'Main navigation' });
    expect(
      within(mainNav('Main navigation')).getByRole('link', { name: /Today/ }),
    ).toBeInTheDocument();
  });

  // Satu tes per rute: saat seluruh tes berjalan dan mesin sibuk, rute lazy pertama kali
  // ditransform vitest bisa lama; per rute diberi waktu sendiri.
  it.each([
    '/schedule/new',
    '/schedule/123',
    '/schedule/routine/a1',
    '/focus',
    '/focus/boards/b1',
    '/focus/stats',
    '/workspace',
    '/spaces',
    '/books',
    '/books/notes',
    '/guard/apps',
    '/wakeup',
    '/wakeup/new',
    '/wakeup/setup',
    '/wakeup/morning',
    '/coach',
    '/settings',
    '/settings/sync',
    '/settings/productivity',
    '/settings/schedule',
    '/settings/reminders',
    '/settings/permissions',
    '/settings/appearance',
    '/settings/coach',
    '/onboarding',
  ])(
    'memuat rute %s dari blueprint tanpa jatuh ke 404',
    async (path) => {
      await renderAt(path);
      expect(
        await screen.findByRole('heading', { level: 1 }, { timeout: 25_000 }),
      ).toBeInTheDocument();
      expect(screen.queryByText('Halaman tidak ditemukan')).not.toBeInTheDocument();
    },
    30_000,
  );
});
