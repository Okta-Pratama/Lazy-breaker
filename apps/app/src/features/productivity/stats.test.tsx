import { newId } from '@lazy-breaker/core';
import { createRepository, type LazyBreakerDb } from '@lazy-breaker/db';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp, TEST_SPACE, TEST_USER } from '@/test/render-app';

// Rabu, 9 Des 2026 pukul 10:00 WIB.
const NOW = new Date('2026-12-09T10:00:00+07:00');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const deps = () => ({ now: Date.now, newId, userId: () => TEST_USER });
/** Urungkan mengenali baris yang berubah dari jamnya, jadi jamnya harus maju. */
const tick = () => vi.setSystemTime(Date.now() + 1000);

async function seed(db: LazyBreakerDb) {
  const types = createRepository(db, 'activity_types', deps());
  const type = (slug: string, name: string, position: number) =>
    types.create({
      slug,
      name,
      icon: 'code',
      color: '#7C3AED',
      is_productive: true,
      weight: 1,
      position,
    });
  const coding = await type('ngoding', 'Ngoding', 1);
  const reading = await type('membaca', 'Membaca', 2);
  const sessions = createRepository(db, 'activity_sessions', deps());
  const session = (start: string, end: string, extra: { note?: string; rating?: number } = {}) =>
    sessions.create({
      space_id: TEST_SPACE,
      device_id: null,
      activity_type_id: coding.id,
      card_id: null,
      book_id: null,
      whiteboard_id: null,
      source: 'timer',
      started_at: new Date(start).toISOString(),
      ended_at: new Date(end).toISOString(),
      paused_seconds: 0,
      active_seconds: (Date.parse(end) - Date.parse(start)) / 1000,
      note: extra.note ?? null,
      focus_rating: extra.rating ?? null,
      idle_seconds: 0,
      idle_kept_seconds: 0,
    });
  // Kemarin 3 jam (target 3 jam tercapai), hari ini 1,5 jam.
  await session('2026-12-08T13:00:00+07:00', '2026-12-08T16:00:00+07:00');
  await session('2026-12-09T08:00:00+07:00', '2026-12-09T09:30:00+07:00', {
    note: '=SUM(A1), "rapi"',
    rating: 4,
  });
  const goal = await createRepository(db, 'goals', deps()).create({
    activity_type_id: coding.id,
    period: 'daily',
    target_minutes: 60,
    is_active: true,
  });
  return { coding, reading, goal };
}

/** `\s`: angka dan satuannya disambung spasi yang tidak bisa pecah. */
const region = (name: string) =>
  screen.findByRole('region', { name: new RegExp(`^${name.replaceAll(' ', '\\s')}$`) });

describe('Perkembangan', () => {
  it('belum ada catatan: jelaskan isinya, ajak mulai, dan target sudah bisa diatur', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/focus/stats');
    expect(
      await screen.findByText('Belum ada catatan waktu', {}, { timeout: 15_000 }),
    ).toBeInTheDocument();
    expect(within(await region('Target')).getByText('0 mnt dari 3 jam')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Skor hari ini' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Mulai fokus' }));
    expect(await screen.findByRole('dialog', { name: 'Mulai fokus' })).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.pathname).toBe('/focus'));
    // Lembarnya milik timer seluruh aplikasi, jadi ditutup sebelum tes berikutnya.
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  }, 20_000);

  it('ringkasan 7 hari, tiap hari, target, skor, dan 12 minggu memakai angka yang sama', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus/stats');
    await seed(db);

    const main = await region('Waktu fokus 4 jam 30 mnt');
    expect(main).toHaveTextContent(/Target 3\sjam sehari tercapai 1 hari\.$/);

    const days = await region('Tiap hari');
    expect(within(days).getByText(/^Hari ini, 1\sjam 30\smnt dari target 3\sjam$/)).toBeVisible();
    await user.click(
      within(days).getByRole('radio', { name: /^Selasa, 3\sjam, target tercapai$/ }),
    );
    expect(within(days).getByText(/^Selasa, 3\sjam, target tercapai$/)).toBeVisible();
    const types = within(days).getByRole('list', { name: 'Per jenis' });
    expect(within(types).getAllByRole('listitem')).toHaveLength(1);
    expect(types).toHaveTextContent(/Ngoding.*4\sjam 30\smnt/);

    const targets = await region('Target');
    expect(within(targets).getByText('1 jam 30 mnt dari 3 jam')).toBeInTheDocument();
    expect(within(targets).getByText('1 jam 30 mnt dari 1 jam')).toBeInTheDocument();

    // Hanya waktu fokus yang berlaku hari ini, jadi bagiannya seluruh skor.
    const score = await region('Skor hari ini');
    expect(within(score).getByText('50', { exact: true })).toBeInTheDocument();
    expect(within(score).getByText('50 dari 100')).toBeInTheDocument();
    expect(within(score).getByText('1 jam 30 mnt dari target 3 jam')).toBeInTheDocument();

    const map = await region('12 minggu terakhir');
    expect(
      within(map).getByRole('radio', { name: /^Selasa 8 Desember, 3\sjam, target tercapai$/ }),
    ).toBeInTheDocument();
    expect(within(map).getByText('Berturut-turut sekarang').closest('li')).toHaveTextContent(
      '1 hari',
    );

    const hours = await region('Jam berapa kamu paling fokus');
    // Empat jam sama banyaknya: yang paling pagi yang disebut.
    expect(within(hours).getByText(/^Paling banyak pukul 08\.00 sampai 09\.00/)).toBeVisible();
    expect(within(hours).getByText('4 dari 5')).toBeInTheDocument();
  }, 20_000);

  it('minggu lalu dibuka tanpa mengubah bagian lain', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus/stats');
    await seed(db);
    await user.click(await screen.findByRole('radio', { name: 'Minggu lalu' }));
    expect(await region('Waktu fokus 0 mnt')).toHaveTextContent(
      'Tidak ada waktu fokus minggu lalu.',
    );
    expect(screen.queryByRole('region', { name: 'Tiap hari' })).toBeNull();
    expect(await region('Skor hari ini')).toBeInTheDocument();
  }, 20_000);

  it('jenis yang sudah dihapus tetap dihitung dan tetap bernama', async () => {
    const { db } = await renderApp('/focus/stats');
    const { coding } = await seed(db);
    await region('Waktu fokus 4 jam 30 mnt');
    tick();
    await createRepository(db, 'activity_types', deps()).softDelete(coding.id);
    // Targetnya ikut hilang; waktunya tidak.
    await waitFor(() => expect(screen.queryByText('Ngoding hari ini')).toBeNull());
    expect(await region('Waktu fokus 4 jam 30 mnt')).toBeInTheDocument();
    expect(within(await region('Tiap hari')).getByText('Ngoding')).toBeInTheDocument();
  }, 20_000);

  it('target diubah, ditambah, yang ganda ditolak, dan yang dihapus bisa diurungkan', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus/stats');
    const { reading, goal } = await seed(db);
    const living = async () =>
      (await db.rows('goals').toArray()).filter((g) => g.deleted_at === null);

    await user.click(await screen.findByRole('button', { name: 'Fokus hari ini' }));
    await user.selectOptions(await screen.findByLabelText('Lama sehari'), '120');
    tick();
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText('Target Fokus jadi 2 jam sehari')).toBeInTheDocument();
    await waitFor(async () =>
      expect(within(await region('Target')).getByText('1 jam 30 mnt dari 2 jam')).toBeVisible(),
    );

    // Ngoding sudah punya target harian, jadi yang ditawarkan lebih dulu Membaca.
    await user.click(screen.getByRole('button', { name: 'Tambah target' }));
    const type = await screen.findByLabelText('Jenis');
    expect(type).toHaveValue(reading.id);
    await user.selectOptions(type, 'Ngoding');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText(/^Ngoding sudah punya target tiap hari\./)).toBeInTheDocument();
    expect(type).toHaveFocus();
    await user.click(screen.getByRole('radio', { name: 'Tiap minggu' }));
    await user.selectOptions(screen.getByLabelText('Lama seminggu'), '300');
    tick();
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText('Target Ngoding jadi 5 jam seminggu')).toBeInTheDocument();
    await waitFor(async () => expect(await living()).toHaveLength(2));

    await user.click(await screen.findByRole('button', { name: 'Ngoding hari ini' }));
    tick();
    await user.click(await screen.findByRole('button', { name: 'Hapus' }));
    await waitFor(async () => expect((await living()).map((g) => g.id)).not.toContain(goal.id));
    await user.click(await screen.findByRole('button', { name: 'Urungkan' }));
    await waitFor(async () => expect((await living()).map((g) => g.id)).toContain(goal.id));
  }, 20_000);

  it('unduhan memakai judul kolom yang diterjemahkan dan menetralkan formula', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus/stats');
    await seed(db);
    let blob: Blob | undefined;
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => {
      blob = b as Blob;
      return 'blob:csv';
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    await user.click(await screen.findByRole('button', { name: 'Unduh catatan waktu' }));
    expect(
      await screen.findByText('"lazybreaker-catatan-waktu-2026-12-09.csv" tersimpan'),
    ).toBeInTheDocument();
    expect(click).toHaveBeenCalled();
    const text = (await (blob as Blob).text()).replace(/^\uFEFF/, '');
    const lines = text.split('\r\n');
    expect(lines[0]).toBe(
      'Tanggal,Mulai,Selesai,Jenis,Asal catatan,Menit aktif,Menit jeda,Catatan,Nilai fokus',
    );
    expect(lines[2]).toBe(`2026-12-09,08:00,09:30,Ngoding,Timer,90,0,"'=SUM(A1), ""rapi""",4`);
  }, 20_000);

  it('Hari Ini memakai skor yang sama, dengan rincian yang sama', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    await seed(db);
    const card = await region('Sejauh ini');
    await user.click(
      await within(card).findByRole('button', { name: 'Skor hari ini 50 dari 100' }),
    );
    const detail = await screen.findByRole('dialog', { name: 'Skor hari ini' });
    expect(within(detail).getByText('50 dari 100')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(within(card).getByRole('link', { name: 'Waktu fokus' }));
    expect(
      await screen.findByRole('heading', { name: 'Perkembangan', level: 1 }),
    ).toBeInTheDocument();
  }, 20_000);
});
