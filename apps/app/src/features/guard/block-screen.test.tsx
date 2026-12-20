import type { BlockScreen } from '@lazy-breaker/platform';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import { BlockScreenView, type BlockScreenActions } from './components/BlockScreenView';

const base: BlockScreen = {
  appId: 'steam.exe',
  appName: 'Steam',
  reason: 'quota_exhausted',
  emergencyAllowed: true,
  windowTitle: null,
  sessionName: null,
  productiveMinutes: 20,
  requiredMinutes: 54,
  unlockMinutes: 25,
  waitSeconds: 3,
  grantMinutes: 5,
  maxPerDay: 2,
  day: '2026-12-20',
  killAt: null,
};

/** Mock terpisah (bukan method objek) supaya bisa diperiksa tanpa melepas `this`. */
function actions(granted = true) {
  const close = vi.fn<() => void>();
  const openRoute = vi.fn<(route: string) => void>();
  const emergencyUnlock = vi.fn(() => Promise.resolve(granted));
  const value: BlockScreenActions = {
    close: () => {
      close();
    },
    openRoute: (route) => {
      openRoute(route);
    },
    emergencyUnlock: () => emergencyUnlock(),
  };
  return { value, close, openRoute, emergencyUnlock };
}

describe('layar blokir Windows', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('kuota habis: tombol fokus membuka rute fokus di jendela utama', () => {
    const a = actions();
    render(<BlockScreenView screen={base} actions={a.value} />);
    expect(screen.getByRole('heading', { name: 'Waktu Santai hari ini habis' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Mulai fokus 25 menit' }));
    expect(a.openRoute).toHaveBeenCalledWith('/focus?start=25');
    fireEvent.click(screen.getByRole('button', { name: 'Kembali' }));
    expect(a.close).toHaveBeenCalled();
  });

  it('akses darurat: tunggu, centang komitmen, lalu buka', async () => {
    const a = actions();
    render(<BlockScreenView screen={base} actions={a.value} />);
    fireEvent.click(screen.getByRole('button', { name: 'Akses darurat' }));
    const confirm = screen.getByRole('button', { name: 'Buka dengan akses darurat' });
    expect(screen.getByText('Tarik napas dulu. Tombol aktif dalam 3 detik.')).toBeTruthy();
    fireEvent.click(screen.getByRole('checkbox'));
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
    for (let i = 0; i < 3; i++) {
      await act(() => vi.advanceTimersByTimeAsync(1000));
    }
    expect(screen.getByText('Kalau memang darurat, centang lalu buka.')).toBeTruthy();
    expect((confirm as HTMLButtonElement).disabled).toBe(false);
    await act(async () => {
      fireEvent.click(confirm);
      await Promise.resolve();
    });
    expect(a.emergencyUnlock).toHaveBeenCalledTimes(1);
  });

  it('jatah darurat habis menampilkan pesan', async () => {
    const a = actions(false);
    render(<BlockScreenView screen={{ ...base, waitSeconds: 0 }} actions={a.value} />);
    fireEvent.click(screen.getByRole('button', { name: 'Akses darurat' }));
    fireEvent.click(screen.getByRole('checkbox'));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Buka dengan akses darurat' }));
      await Promise.resolve();
    });
    expect(screen.getByRole('alert').textContent).toBe('Jatah akses darurat hari ini sudah habis.');
  });

  it('jadwal ketat: tanpa tombol fokus maupun darurat', () => {
    render(
      <BlockScreenView
        screen={{
          ...base,
          reason: 'schedule_strict',
          windowTitle: 'Tidur',
          emergencyAllowed: false,
        }}
        actions={actions().value}
      />,
    );
    expect(screen.queryByRole('button', { name: /Mulai fokus/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Akses darurat' })).toBeNull();
    expect(screen.getByText(/Jadwal Tidur sedang berjalan/)).toBeTruthy();
  });

  it('hitung mundur tutup paksa berjalan per detik', async () => {
    const now = Date.parse('2026-12-20T03:00:00.000Z');
    vi.setSystemTime(now);
    render(
      <BlockScreenView
        screen={{ ...base, killAt: '2026-12-20T03:00:10.000Z' }}
        actions={actions().value}
      />,
    );
    expect(screen.getByRole('alert').textContent).toContain('Steam akan ditutup dalam 10 detik');
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(screen.getByRole('alert').textContent).toContain('dalam 7 detik');
  });

  it('uji coba menutup sendiri setelah 10 detik', async () => {
    const a = actions();
    render(<BlockScreenView screen={{ ...base, reason: 'test' }} actions={a.value} />);
    expect(screen.queryByRole('button', { name: 'Kembali' })).toBeNull();
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(a.close).toHaveBeenCalledTimes(1);
  });
});
