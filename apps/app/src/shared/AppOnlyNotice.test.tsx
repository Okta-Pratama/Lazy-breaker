import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import '@/i18n';
import { AppOnlyNotice } from './AppOnlyNotice';

afterEach(() => vi.unstubAllEnvs());

it('tanpa tautan unduhan: menyebut aplikasinya segera hadir', () => {
  vi.stubEnv('VITE_DOWNLOAD_ANDROID_URL', '');
  render(<AppOnlyNotice title="Judul" description="Isi" />);
  expect(screen.getByRole('complementary', { name: 'Judul' })).toHaveTextContent(
    'Judul. Isi Aplikasi Android segera hadir.',
  );
  expect(screen.queryByRole('link')).toBeNull();
});

it('dengan tautan unduhan: menampilkan tautannya', () => {
  vi.stubEnv('VITE_DOWNLOAD_ANDROID_URL', 'https://example.com/app.apk');
  render(<AppOnlyNotice title="Judul" description="Isi" />);
  expect(screen.getByRole('link', { name: 'Unduh aplikasi Android' })).toHaveAttribute(
    'href',
    'https://example.com/app.apk',
  );
});
