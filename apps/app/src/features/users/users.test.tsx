import type { ManagedUserDetail } from '@lazy-breaker/core';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp, TEST_USER } from '@/test/render-app';

const RANI = '9b000000-0000-4000-8000-000000000001';
const person = (extra: Partial<ManagedUserDetail> = {}): ManagedUserDetail => ({
  id: RANI,
  name: 'Rani Putri',
  email: 'rani@test.local',
  createdAt: '2026-12-12T03:00:00Z',
  lastSignInAt: '2027-01-01T02:12:00Z',
  disabled: false,
  admin: false,
  onlyAdmin: false,
  photosToday: 2,
  messagesToday: 5,
  photosMonth: 31,
  messagesMonth: 84,
  quota: null,
  shared: { photosPerDay: 5, messagesPerDay: 20 },
  history: [],
  ...extra,
});
const ME = person({
  id: TEST_USER,
  name: 'Okta',
  email: 'okta@test.local',
  admin: true,
  onlyAdmin: true,
});
const open = (path: string, people = [ME, person()], fresh = true) =>
  renderApp(path, {
    setupBooks: ({ catalog }) => (catalog.admin = true),
    setupAdmin: (admin) => Object.assign(admin, { people, fresh }),
  });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-01T04:00:00Z') });
  return () => vi.useRealTimers();
});

describe('Pengguna', () => {
  it('daftar bisa dicari dan disaring', async () => {
    const user = userEvent.setup();
    await open('/settings/users', [
      ME,
      person(),
      person({ id: RANI.replace(/1$/, '3'), name: 'Sari Dewi', email: 's@x.id', disabled: true }),
    ]);
    expect(await screen.findByText('3 orang')).toBeInTheDocument();
    const rani = screen.getByRole('link', { name: 'Rani Putri' }).closest('li');
    expect(rani).toHaveTextContent('Terakhir masuk hari ini');
    expect(rani).toHaveTextContent('12 Des 2026');
    expect(rani).toHaveTextContent('2 foto, 5 pesan');

    await user.click(screen.getByRole('radio', { name: 'Nonaktif' }));
    await waitFor(() => expect(screen.queryByText('Rani Putri')).not.toBeInTheDocument());
    expect(screen.getByRole('link', { name: 'Sari Dewi' })).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Semua' }));
    await user.type(screen.getByRole('searchbox', { name: 'Cari nama atau email' }), 'tidak ada');
    expect(await screen.findByText('Tidak ada yang cocok.')).toBeInTheDocument();
  });

  it('jatah khusus baru tersimpan setelah ditekan Simpan', async () => {
    const user = userEvent.setup();
    const { admin } = await open(`/settings/users/${RANI}`);
    await user.click(await screen.findByRole('switch', { name: 'Atur khusus orang ini' }));
    await user.click(screen.getByRole('button', { name: 'Tambah Foto setiap hari' }));
    expect(admin.people[1]?.quota).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Simpan jatah' }));
    await waitFor(() =>
      expect(admin.people[1]?.quota).toEqual({ photosPerDay: 6, messagesPerDay: 20 }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Simpan jatah' })).not.toBeInTheDocument(),
    );
  });

  it('menonaktifkan akun meminta kata sandi bila server memintanya', async () => {
    const user = userEvent.setup();
    const { admin, auth } = await open(`/settings/users/${RANI}`, undefined, false);
    auth.users.set('okta@test.local', { id: TEST_USER, password: 'benar-123', confirmed: true });
    await user.click(await screen.findByRole('button', { name: 'Nonaktifkan' }));
    const sheet = within(await screen.findByRole('dialog', { name: 'Nonaktifkan Rani Putri?' }));
    await user.click(sheet.getByRole('button', { name: 'Nonaktifkan' }));
    const field = await sheet.findByLabelText('Kata sandimu');
    expect(admin.people[1]?.disabled).toBe(false);

    await user.type(field, 'salah');
    await user.click(sheet.getByRole('button', { name: 'Nonaktifkan' }));
    expect(await sheet.findByText('Kata sandi ini tidak cocok.')).toBeInTheDocument();
    expect(admin.people[1]?.disabled).toBe(false);

    admin.fresh = true;
    await user.clear(field);
    await user.type(field, 'benar-123');
    await user.click(sheet.getByRole('button', { name: 'Nonaktifkan' }));
    expect(await screen.findByRole('button', { name: 'Aktifkan lagi' })).toBeInTheDocument();
    expect(admin.people[1]?.disabled).toBe(true);
    // Akun nonaktif tidak bisa sekaligus dijadikan admin.
    expect(screen.getByRole('switch', { name: 'Admin' })).toBeDisabled();
  });

  it('batal tidak mengubah apa pun, dan admin terakhir tidak bisa dicabut', async () => {
    const user = userEvent.setup();
    const { admin } = await open(`/settings/users/${RANI}`);
    await user.click(await screen.findByRole('switch', { name: 'Admin' }));
    const sheet = within(await screen.findByRole('dialog', { name: 'Jadikan Rani Putri admin?' }));
    await user.click(sheet.getByRole('button', { name: 'Batal' }));
    expect(admin.people[1]?.admin).toBe(false);
    expect(screen.getByRole('switch', { name: 'Admin' })).not.toBeChecked();
  });

  it('rincian admin satu-satunya: tidak bisa dicabut maupun dinonaktifkan', async () => {
    await open(`/settings/users/${TEST_USER}`);
    expect(await screen.findByRole('switch', { name: 'Admin' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Nonaktifkan' })).toBeDisabled();
  });

  it('riwayat menyebut siapa mengubah apa', async () => {
    await open(`/settings/users/${RANI}`, [
      ME,
      person({
        history: [
          {
            id: RANI,
            action: 'quota_set',
            at: '2027-01-01T03:05:00Z',
            by: 'Okta',
            detail: { photosFrom: 5, photosTo: 10, messagesFrom: 20, messagesTo: 20 },
          },
        ],
      }),
    ]);
    expect(await screen.findByText('Jatah foto diubah dari 5 menjadi 10')).toBeInTheDocument();
    expect(screen.getByText('Hari ini, 10.05, oleh Okta')).toBeInTheDocument();
    expect(screen.queryByText(/Jatah pesan diubah/)).not.toBeInTheDocument();
  });

  it('bukan admin: menunya tidak ada dan halamannya kembali ke Pengaturan', async () => {
    const { router } = await renderApp('/settings/users', {
      setupAdmin: (admin) => (admin.users = () => Promise.reject(new Error('hanya admin'))),
    });
    await waitFor(() => expect(router.state.location.pathname).toBe('/settings'));
    expect(screen.queryByRole('link', { name: 'Pengguna' })).not.toBeInTheDocument();
  });
});
