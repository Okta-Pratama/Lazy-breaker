import { createPlatform, type PlatformKind } from '@lazy-breaker/platform';
import { act, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from './layout/AppShell';
import { createQueryClient } from './query-client';
import { Providers } from './Providers';
import { RouteErrorFallback } from './RouteErrorFallback';
import { routes } from './router';
import { useUiStore } from './stores/ui-store';

function renderAt(path: string, kind: PlatformKind = 'web') {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return render(
    <Providers platform={createPlatform(kind)} queryClient={createQueryClient()}>
      <RouterProvider router={router} />
    </Providers>,
  );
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
  it('memberi Wake Up badge "Android", bukan "Aplikasi", dan Lazy Guard tanpa badge', async () => {
    renderAt('/', 'desktop');
    await screen.findByRole('heading', { level: 1, name: 'Hari Ini' });
    const nav = mainNav();
    const wakeUp = within(nav).getByRole('link', { name: /Wake Up/ });
    expect(wakeUp).toHaveTextContent('Android');
    expect(wakeUp).not.toHaveTextContent('Aplikasi');
    expect(within(nav).getByRole('link', { name: /Lazy Guard/ })).not.toHaveTextContent('Aplikasi');
  });

  it('menjelaskan bahwa Wake Up hanya ada di Android, bukan menyebut browser', async () => {
    renderAt('/wakeup', 'desktop');
    expect(
      await screen.findByRole('heading', { name: 'Hanya tersedia di Android' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/browser/)).not.toBeInTheDocument();
  });
});

describe('Wake Up di web', () => {
  it('menyebut Android saja, bukan "Android atau Windows", karena Windows tidak punya Wake Up', async () => {
    renderAt('/wakeup');
    expect(
      await screen.findByRole('heading', { name: 'Hanya tersedia di Android' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Windows/)).not.toBeInTheDocument();
    expect(within(mainNav()).getByRole('link', { name: /Wake Up/ })).toHaveTextContent('Android');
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
  it('membuka Hari Ini di / dengan navigasi ke Jadwal', async () => {
    renderAt('/');
    expect(await screen.findByRole('heading', { level: 1, name: 'Hari Ini' })).toBeInTheDocument();
    expect(within(mainNav()).getByRole('link', { name: /Jadwal/ })).toHaveAttribute(
      'href',
      '/schedule',
    );
  });

  it('menandai item nav yang aktif dengan aria-current', async () => {
    renderAt('/schedule');
    await screen.findByRole('heading', { level: 1, name: 'Jadwal' });
    const nav = mainNav();
    expect(within(nav).getByRole('link', { name: /Jadwal/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('menyembunyikan navigasi di reader (layar penuh)', async () => {
    renderAt('/books/abc/read');
    expect(await screen.findByRole('heading', { level: 1, name: 'Pembaca' })).toBeInTheDocument();
    expect(screen.queryAllByRole('navigation', { name: 'Navigasi utama' })).toHaveLength(0);
    expect(screen.getByRole('link', { name: 'Kembali' })).toHaveAttribute('href', '/books');
  });

  it('menyembunyikan navigasi di editor whiteboard (layar penuh)', async () => {
    renderAt('/workspace/xyz');
    await screen.findByRole('heading', { level: 1, name: 'Editor whiteboard' });
    expect(screen.queryAllByRole('navigation', { name: 'Navigasi utama' })).toHaveLength(0);
  });

  it('menampilkan halaman tidak ditemukan untuk rute asing', async () => {
    renderAt('/tidak-ada');
    expect(
      await screen.findByRole('heading', { name: 'Halaman tidak ditemukan' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Kembali ke Hari Ini' })).toHaveAttribute('href', '/');
  });

  it('menandai Lazy Guard sebagai khusus aplikasi di web', async () => {
    renderAt('/guard');
    expect(
      await screen.findByRole('heading', { name: 'Belum bisa dipakai di browser' }),
    ).toBeInTheDocument();
    const nav = mainNav();
    expect(within(nav).getByRole('link', { name: /Lazy Guard/ })).toHaveTextContent('Aplikasi');
  });

  it('mengganti label navigasi saat bahasa diubah ke English', async () => {
    renderAt('/');
    await screen.findByRole('heading', { level: 1, name: 'Hari Ini' });
    act(() => useUiStore.getState().setLanguage('en'));
    await screen.findAllByRole('navigation', { name: 'Main navigation' });
    expect(
      within(mainNav('Main navigation')).getByRole('link', { name: /Today/ }),
    ).toBeInTheDocument();
  });

  it('memuat setiap rute dari blueprint tanpa jatuh ke 404', async () => {
    const paths = [
      '/schedule/new',
      '/schedule/123',
      '/schedule/routine/a1',
      '/focus',
      '/focus/boards/b1',
      '/focus/stats',
      '/workspace',
      '/books',
      '/guard/apps',
      '/wakeup',
      '/wakeup/morning',
      '/coach',
      '/settings',
      '/settings/sync',
      '/onboarding',
    ];
    for (const path of paths) {
      const { unmount } = renderAt(path);
      expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
      expect(screen.queryByText('Halaman tidak ditemukan')).not.toBeInTheDocument();
      unmount();
    }
  });
});
