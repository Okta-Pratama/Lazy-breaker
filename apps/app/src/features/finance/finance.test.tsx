import { addDays, periodOf, previousPeriodStart } from '@lazy-breaker/core';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  enableFinance,
  live,
  repoOf,
  seedExpense,
  seedGoal,
  seedIncome,
  seedPocket,
  today,
} from '@/test/finance-data';
import { renderApp, TEST_USER } from '@/test/render-app';

/** Senin 28 Des 2026, 10.00 WIB; gajian tanggal 25, jadi periodenya 25 Des – 24 Jan. */
const NOW = new Date('2026-12-28T03:00:00Z');
const later = (minutes: number) => vi.setSystemTime(NOW.getTime() + minutes * 60_000);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  return () => vi.useRealTimers();
});

describe('Keuangan: mulai dan uang masuk', () => {
  it('pertama kali: atur gajian, dapat contoh pos, catat gaji, terbagi 50/20/20/10', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/finance');
    await user.clear(await screen.findByLabelText('Tanggal gajian'));
    await user.type(screen.getByLabelText('Tanggal gajian'), '25');
    await user.type(screen.getByLabelText('Gaji per bulan'), '8000000');
    await user.click(screen.getByRole('button', { name: 'Mulai' }));

    // Sebelum ada uang, yang tampil pertanyaannya dan pembagiannya, bukan sederet Rp0.
    expect(
      await screen.findByRole('region', { name: 'Gaji bulan ini sudah masuk?' }),
    ).toBeInTheDocument();
    const shares = screen.getByRole('region', { name: 'Nanti dibagi ke' });
    expect(within(shares).getByText('Kebutuhan')).toBeInTheDocument();
    expect(within(shares).getByText('50%')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Catat Rp8.000.000' }));

    await waitFor(async () => expect(await live(db, 'finance_incomes')).toHaveLength(1));
    const [income] = await live(db, 'finance_incomes');
    const pockets = await live(db, 'finance_pockets');
    expect(pockets).toHaveLength(7);
    const byName = (name: string) => pockets.find((p) => p.name === name)?.id ?? '';
    expect(income?.allocation[byName('Kebutuhan')]).toBe(4_000_000);
    expect(income?.allocation[byName('Tabungan')]).toBe(1_600_000);
    expect(income?.allocation[byName('Sedekah')]).toBe(800_000);
    expect(income?.allocation[byName('Makan')]).toBe(2_400_000);
    expect(income?.period_start).toBe('2026-12-25');

    const remaining = await screen.findByRole('region', { name: 'Sisa tiap pos' });
    expect(within(remaining).getByText('Rp8.000.000')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Catat Rp8.000.000' })).not.toBeInTheDocument();
  });

  it('gaji yang dicatat ulang di bulan yang sama menggantikan, bukan menggandakan', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/finance');
    await enableFinance(db);
    await seedPocket(db, 'Semua');
    await user.click(await screen.findByRole('button', { name: 'Catat Rp8.000.000' }));
    await waitFor(async () => expect(await live(db, 'finance_incomes')).toHaveLength(1));

    await router.navigate('/finance/income/new?kind=salary');
    const amount = await screen.findByLabelText('Nominal');
    await user.clear(amount);
    await user.type(amount, '9000000');
    expect(
      await screen.findByText(/sudah tercatat Rp8\.000\.000\. Menyimpan akan menggantinya\./),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(async () => {
      const rows = await live(db, 'finance_incomes');
      expect(rows).toHaveLength(1);
      expect(rows[0]?.amount).toBe(9_000_000);
    });
  });

  it('gaji yang cair sebelum gajian: bisa dipilih untuk bulan mana, dan tidak hilang dari layar', async () => {
    vi.setSystemTime(new Date('2027-01-22T03:00:00Z'));
    const user = userEvent.setup();
    const { db } = await renderApp('/finance/income/new?kind=salary');
    await enableFinance(db);
    const all = await seedPocket(db, 'Semua');
    await seedIncome(
      db,
      { [all.id]: 8_000_000 },
      { kind: 'salary', received_on: '2026-12-25', period_start: '2026-12-25' },
    );
    const months = await screen.findByRole('group', { name: 'Untuk bulan' });
    // Gaji bulan ini sudah tercatat, jadi yang diusulkan bulan berikutnya.
    await waitFor(() =>
      expect(within(months).getByRole('radio', { name: '25 Jan – 24 Feb' })).toBeChecked(),
    );
    expect(screen.getByRole('status')).toHaveTextContent('Dihitung untuk 25 Jan – 24 Feb.');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(
      await screen.findByText('Rp8.000.000 untuk 25 Jan – 24 Feb sudah dicatat.'),
    ).toBeInTheDocument();
    expect((await live(db, 'finance_incomes')).map((i) => i.period_start).sort()).toEqual([
      '2026-12-25',
      '2027-01-25',
    ]);
  });

  it('uang masuk bisa diubah: nominal baru dibagi lagi, ganti catatan saja tidak', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/finance');
    await enableFinance(db);
    const all = await seedPocket(db, 'Semua');
    // Dibagi dengan cara lama: hanya separuhnya yang masuk pos.
    const income = await seedIncome(db, { [all.id]: 500_000 }, { amount: 1_000_000 });

    await router.navigate(`/finance/income/${income.id}`);
    await user.type(await screen.findByLabelText('Catatan'), 'Bonus');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(async () =>
      expect(await live(db, 'finance_incomes')).toMatchObject([
        { note: 'Bonus', allocation: { [all.id]: 500_000 } },
      ]),
    );
    await screen.findByRole('region', { name: 'Sisa tiap pos' });

    await router.navigate(`/finance/income/${income.id}`);
    const amount = await screen.findByLabelText('Nominal');
    await user.clear(amount);
    await user.type(amount, '2000000');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(async () =>
      expect(await live(db, 'finance_incomes')).toMatchObject([
        { id: income.id, amount: 2_000_000, allocation: { [all.id]: 2_000_000 } },
      ]),
    );
  });

  it('penghasilan tidak tetap dan berdagang: modal disisihkan dulu, tanpa gajian', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/finance');
    await user.click(await screen.findByRole('radio', { name: /Tidak tetap/ }));
    expect(screen.queryByLabelText('Tanggal gajian')).toBeNull();
    await user.click(screen.getByRole('radio', { name: '2 minggu' }));
    await user.click(screen.getByRole('switch', { name: 'Saya berdagang' }));
    await user.click(screen.getByRole('button', { name: 'Mulai' }));

    await user.click(await screen.findByRole('link', { name: 'Catat uang masuk' }));
    expect(await screen.findByRole('heading', { name: 'Catat uang masuk' })).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'Gaji' })).toBeNull();
    await user.type(await screen.findByLabelText('Nominal'), '1000000');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(async () => expect(await live(db, 'finance_incomes')).toHaveLength(1));
    const [income] = await live(db, 'finance_incomes');
    const pockets = await live(db, 'finance_pockets');
    const share = (name: string) =>
      income?.allocation[pockets.find((p) => p.name === name)?.id ?? ''];
    expect(share('Modal')).toBe(500_000);
    expect(share('Kebutuhan')).toBe(300_000);
    expect(share('Simpanan bulan sepi')).toBe(100_000);
    expect(income?.period_start).toBe('2026-12-01');
    const settings = await db.rows('user_settings').get(TEST_USER);
    expect(settings?.finance).toMatchObject({
      incomeType: 'irregular',
      coverDays: 14,
      bufferPocketId: pockets.find((p) => p.name === 'Simpanan bulan sepi')?.id,
    });
  });
});

describe('Keuangan: uang keluar dan Riwayat', () => {
  it('catat dengan tombol angka: akibatnya terlihat dulu, sisanya berkurang, bisa diurungkan', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/finance');
    await enableFinance(db);
    const makan = await seedPocket(db, 'Makan');
    await seedIncome(db, { [makan.id]: 1_000_000 });

    await user.click(await screen.findByRole('link', { name: 'Uang keluar' }));
    const keypad = await screen.findByRole('group', { name: 'Tombol angka' });
    for (const key of ['2', '5', '000'])
      await user.click(within(keypad).getByRole('button', { name: key }));
    await user.click(screen.getByRole('radio', { name: /Makan/ }));
    expect(screen.getByRole('status')).toHaveTextContent('Makan tersisa Rp975.000 setelah ini');
    later(1);
    await user.click(screen.getByRole('button', { name: 'Simpan' }));

    expect(await screen.findByText('Rp25.000 keluar dari Makan')).toBeInTheDocument();
    expect(await live(db, 'finance_expenses')).toMatchObject([
      { pocket_id: makan.id, amount: 25_000 },
    ]);
    const remaining = await screen.findByRole('region', { name: 'Sisa tiap pos' });
    expect(await within(remaining).findAllByText('Rp975.000')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    expect(await within(remaining).findAllByText('Rp1.000.000')).toHaveLength(2);
    expect(await live(db, 'finance_expenses')).toHaveLength(0);
  });

  it('menyimpan formulir kosong menandai semua yang kurang sekaligus', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/finance/expense/new');
    await enableFinance(db);
    await seedPocket(db, 'Makan');
    await user.click(await screen.findByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText('Isi nominal lebih dari Rp0.')).toBeInTheDocument();
    expect(screen.getByText('Pilih uangnya dari pos mana.')).toBeInTheDocument();
    expect(await db.rows('finance_expenses').count()).toBe(0);
  });

  it('Hari Ini menampilkan sisa uang bulan ini dan tautan mencatat', async () => {
    const { db } = await renderApp('/');
    expect(await screen.findByRole('link', { name: 'Tambah jadwal' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Catat uang keluar' })).toBeNull();
    await enableFinance(db);
    const section = await screen.findByRole('region', { name: 'Ringkasan' });
    const makan = await seedPocket(db, 'Makan');
    await seedIncome(db, { [makan.id]: 1_000_000 });
    expect(await within(section).findByText('Boleh dipakai hari ini')).toBeInTheDocument();
    expect(await within(section).findByText('Sisa bulan ini')).toBeInTheDocument();
    expect(within(section).getByText('Rp1.000.000')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Catat uang keluar' })).toHaveAttribute(
      'href',
      '/finance/expense/new',
    );
  });

  it('dari notifikasi tagihan: pos dan nominalnya sudah terisi, belum tercatat', async () => {
    const { db, router } = await renderApp('/finance');
    await enableFinance(db);
    const kos = await seedPocket(db, 'Kos');
    await router.navigate(`/finance/expense/new?pocket=${kos.id}&amount=1500000`);
    expect(await screen.findByLabelText('Nominal')).toHaveValue('Rp1.500.000');
    expect(screen.getByRole('radio', { name: /Kos/ })).toBeChecked();
    expect(await db.rows('finance_expenses').count()).toBe(0);
  });

  it('yang salah catat bisa dibuka dari Riwayat, diubah, lalu dihapus (T2)', async () => {
    const user = userEvent.setup();
    // Alamat lama tetap sampai ke Riwayat.
    const { db, router } = await renderApp('/finance/expenses');
    await enableFinance(db);
    const makan = await seedPocket(db, 'Makan', { rule_value: 5000 });
    await seedPocket(db, 'Jajan', { rule_value: 5000 });
    const spentAt = new Date().toISOString();
    const expense = await seedExpense(db, makan.id, 250_000, { note: 'Nasi padang' });
    await user.click(await screen.findByRole('link', { name: 'Ubah Nasi padang \u2212Rp250.000' }));
    const amount = await screen.findByLabelText('Nominal');
    await user.clear(amount);
    await user.type(amount, '25000');
    await user.click(screen.getByRole('radio', { name: /Jajan/ }));
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    // Pulang ke tempat asalnya, bukan ke halaman Keuangan.
    await waitFor(() => expect(router.state.location.pathname).toBe('/finance/history'));
    await user.click(await screen.findByRole('link', { name: 'Ubah Nasi padang \u2212Rp25.000' }));
    expect(await db.rows('finance_expenses').get(expense.id)).toMatchObject({
      amount: 25_000,
      spent_at: spentAt,
    });

    await user.click(await screen.findByRole('button', { name: 'Hapus' }));
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Hapus' }),
    );
    expect(await screen.findByText('Belum ada catatan di sini.')).toBeInTheDocument();
    expect(await screen.findByText('"Nasi padang" dihapus')).toBeInTheDocument();
    expect(await live(db, 'finance_expenses')).toHaveLength(0);
  });

  it('Riwayat: uang keluar, masuk, dan pindah jadi satu; mencari sampai ke bulan lain', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/finance/history');
    await enableFinance(db);
    const makan = await seedPocket(db, 'Makan', { rule_value: 5000 });
    const jajan = await seedPocket(db, 'Jajan', { rule_value: 5000 });
    await seedIncome(
      db,
      { [makan.id]: 500_000, [jajan.id]: 500_000 },
      { note: 'Proyek logo', received_on: '2026-12-26' },
    );
    await seedExpense(db, makan.id, 30_000, { note: 'Soto' });
    await seedExpense(db, jajan.id, 45_000, {
      note: 'Kado Rina',
      spent_at: '2026-11-10T05:00:00Z',
    });
    await repoOf(db, 'finance_transfers').create({
      from_pocket_id: jajan.id,
      to_pocket_id: makan.id,
      to_goal_id: null,
      amount: 100_000,
      kind: 'manual',
      period_start: '2026-12-25',
      note: null,
    });

    // Yang terakhir dibuat ditunggu dulu, sisanya pasti sudah tampil.
    expect(
      await screen.findByRole('button', { name: 'Ubah Pindah ke Makan Rp100.000' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ubah Soto/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ubah Proyek logo \+Rp1\.000\.000/ })).toBeVisible();
    expect(screen.queryByRole('link', { name: /Kado Rina/ })).toBeNull();

    await user.type(screen.getByLabelText('Cari catatan'), 'kado');
    expect(await screen.findByRole('link', { name: /Kado Rina/ })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Soto/ })).toBeNull();
    await user.clear(screen.getByLabelText('Cari catatan'));
    await user.click(screen.getByRole('radio', { name: 'Masuk' }));
    expect(await screen.findByRole('link', { name: /Proyek logo/ })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Soto/ })).toBeNull();
  });
});

describe('Keuangan: pos dan memindahkan uang', () => {
  it('pos yang lewat batas bisa ditutup dari pos lain lewat lembar posnya', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/finance');
    await enableFinance(db);
    const makan = await seedPocket(db, 'Makan', { rule_value: 5000 });
    const hiburan = await seedPocket(db, 'Hiburan', { rule_value: 5000, is_daily: false });
    await seedIncome(db, { [makan.id]: 100_000, [hiburan.id]: 300_000 });
    await seedExpense(db, makan.id, 140_000);

    const remaining = await screen.findByRole('region', { name: 'Sisa tiap pos' });
    expect(await within(remaining).findByText('Lewat Rp40.000')).toBeInTheDocument();
    await user.click(within(remaining).getByRole('link', { name: 'Makan' }));
    const sheet = await screen.findByRole('dialog', { name: 'Makan' });
    expect(within(sheet).getByText('Lewat batas')).toBeInTheDocument();
    expect(within(sheet).getByText('Jatah bulan ini')).toBeInTheDocument();
    await user.click(within(sheet).getByRole('button', { name: 'Tutup dari pos lain' }));

    const move = await screen.findByRole('dialog', { name: 'Pindahkan uang' });
    expect(within(move).getByLabelText('Dari')).toHaveValue(hiburan.id);
    expect(within(move).getByLabelText('Ke')).toHaveValue(makan.id);
    expect(within(move).getByLabelText('Nominal')).toHaveValue('Rp40.000');
    later(1);
    await user.click(within(move).getByRole('button', { name: 'Pindahkan' }));
    expect(await screen.findByText('Rp40.000 pindah ke Makan')).toBeInTheDocument();
    await waitFor(() => expect(within(remaining).queryByText('Lewat Rp40.000')).toBeNull());
    expect(await live(db, 'finance_transfers')).toMatchObject([
      { kind: 'manual', from_pocket_id: hiburan.id, to_pocket_id: makan.id, amount: 40_000 },
    ]);
  });

  it('sub-pos yang lewat batas tetap ditulis walau toples induknya masih berisi', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/finance');
    await enableFinance(db);
    const pokok = await seedPocket(db, 'Kebutuhan');
    const listrik = await seedPocket(db, 'Listrik', { parent_id: pokok.id });
    const makan = await seedPocket(db, 'Makan', { parent_id: pokok.id });
    await seedIncome(db, { [pokok.id]: 1_000_000, [listrik.id]: 200_000, [makan.id]: 800_000 });
    await seedExpense(db, listrik.id, 250_000);

    const shelf = await screen.findByRole('region', { name: 'Sisa tiap pos' });
    expect(within(shelf).queryByRole('link', { name: 'Makan' })).toBeNull();
    await user.click(await within(shelf).findByRole('link', { name: 'Listrik lewat Rp50.000' }));
    expect(await screen.findByRole('dialog', { name: 'Listrik' })).toBeInTheDocument();
  });

  it('pemindahan bisa dihapus dari Riwayat dan uangnya kembali', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/finance');
    await enableFinance(db);
    const makan = await seedPocket(db, 'Makan', { rule_value: 5000 });
    const hiburan = await seedPocket(db, 'Hiburan', { rule_value: 5000, is_daily: false });
    await seedIncome(db, { [makan.id]: 100_000, [hiburan.id]: 300_000 });
    await repoOf(db, 'finance_transfers').create({
      from_pocket_id: hiburan.id,
      to_pocket_id: makan.id,
      to_goal_id: null,
      amount: 50_000,
      kind: 'manual',
      period_start: '2026-12-25',
      note: null,
    });
    await user.click(await screen.findByRole('button', { name: 'Ubah Pindah ke Makan Rp50.000' }));
    const sheet = await screen.findByRole('dialog', { name: 'Ubah pemindahan' });
    await user.click(within(sheet).getByRole('button', { name: 'Hapus' }));
    expect(await screen.findByText('Rp50.000 kembali ke Hiburan')).toBeInTheDocument();
    expect(await live(db, 'finance_transfers')).toHaveLength(0);
  });

  it('uang harian menipis: menawarkan simpanan, dan baru pindah setelah dipilih', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/finance');
    const needs = await seedPocket(db, 'Kebutuhan', { rule_value: 8000 });
    const buffer = await seedPocket(db, 'Simpanan', { rule_value: 2000, is_daily: false });
    await enableFinance(db, {
      incomeType: 'irregular',
      coverDays: 30,
      bufferPocketId: buffer.id,
      salaryAmount: null,
    });
    await seedIncome(
      db,
      { [needs.id]: 500_000, [buffer.id]: 500_000 },
      { period_start: '2026-12-01' },
    );
    await screen.findByText('Rp16.500');
    expect(screen.queryByRole('button', { name: 'Pakai simpanan' })).toBeNull();
    await seedExpense(db, needs.id, 440_000);
    await user.click(await screen.findByRole('button', { name: 'Pakai simpanan' }));
    expect(await live(db, 'finance_transfers')).toHaveLength(0);
    const sheet = await screen.findByRole('dialog', { name: 'Pindahkan uang' });
    await user.click(within(sheet).getByRole('button', { name: 'Rp250.000' }));
    expect(within(sheet).getByRole('status')).toHaveTextContent(
      'Aman dipakai per hari: dari Rp2.000 jadi Rp10.000.',
    );
    await user.click(within(sheet).getByRole('button', { name: 'Pindahkan' }));
    await waitFor(async () =>
      expect(await live(db, 'finance_transfers')).toMatchObject([
        { kind: 'manual', from_pocket_id: buffer.id, to_pocket_id: needs.id, amount: 250_000 },
      ]),
    );
  });
});

describe('Keuangan: pergantian bulan', () => {
  it('penutupan bulan lalu ditulis sekali (minus terbawa)', async () => {
    const { db } = await renderApp('/finance');
    await enableFinance(db, { salaryAmount: null });
    const makan = await seedPocket(db, 'Makan');
    const current = periodOf(today(), 25).start;
    const previous = previousPeriodStart(current, 25);
    await seedIncome(db, { [makan.id]: 100_000 }, { received_on: previous });
    await seedExpense(db, makan.id, 130_000, { spent_at: `${previous}T05:00:00Z` });

    await waitFor(
      async () =>
        expect(await live(db, 'finance_transfers')).toMatchObject([
          {
            kind: 'rollover',
            from_pocket_id: makan.id,
            to_pocket_id: makan.id,
            amount: -30_000,
            period_start: current,
          },
        ]),
      { timeout: 5000 },
    );
    expect(await screen.findByText('Lewat Rp30.000')).toBeInTheDocument();
  });

  it('mengganti tanggal gajian: uang yang sudah tercatat tetap terhitung', async () => {
    const { db } = await renderApp('/finance');
    await enableFinance(db, { payday: 1 });
    const makan = await seedPocket(db, 'Makan');
    // Tercatat dengan tanggal gajian lama: period_start bukan awal periode gajian tgl 1.
    const oldStart = addDays(periodOf(today(), 1).start, 1);
    await seedIncome(
      db,
      { [makan.id]: 1_000_000 },
      { received_on: oldStart, period_start: oldStart },
    );
    const remaining = await screen.findByRole('region', { name: 'Sisa tiap pos' });
    expect(await within(remaining).findAllByText('Rp1.000.000')).toHaveLength(2);
  });
});

describe('Keuangan: target', () => {
  it('buat target, sisihkan uang, lalu hapus: uangnya kembali ke posnya', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/finance/goals');
    await enableFinance(db);
    const tabungan = await seedPocket(db, 'Tabungan', { is_daily: false });
    await seedIncome(db, { [tabungan.id]: 2_000_000 });

    await user.click(await screen.findByRole('button', { name: 'Target baru' }));
    const form = await screen.findByRole('dialog', { name: 'Target baru' });
    await user.type(within(form).getByLabelText('Nama target'), 'Laptop baru');
    await user.type(within(form).getByLabelText('Nominal target'), '9000000');
    await user.click(within(form).getByRole('button', { name: 'Simpan' }));

    await user.click(await screen.findByRole('button', { name: 'Sisihkan ke Laptop baru' }));
    const move = await screen.findByRole('dialog', { name: 'Sisihkan ke Laptop baru' });
    expect(within(move).queryByLabelText('Ke')).toBeNull();
    await user.type(within(move).getByLabelText('Nominal'), '500000');
    later(1);
    await user.click(within(move).getByRole('button', { name: 'Sisihkan' }));
    expect(await screen.findByText('Rp500.000 dari Rp9.000.000')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ubah Laptop baru' }));
    const edit = await screen.findByRole('dialog', { name: 'Ubah target' });
    await user.click(within(edit).getByRole('button', { name: 'Hapus' }));
    const ask = await screen.findByRole('alertdialog');
    expect(ask).toHaveTextContent('Rp500.000 yang sudah disisihkan kembali ke Tabungan.');
    await user.click(within(ask).getByRole('button', { name: 'Hapus' }));
    await waitFor(async () => expect(await live(db, 'finance_transfers')).toHaveLength(0));
    expect(await live(db, 'finance_goals')).toHaveLength(0);
  });

  it('menyisihkan mengusulkan nominal per bulan, tetapi tidak sampai mengosongkan pos', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/finance/goals');
    await enableFinance(db);
    const tabungan = await seedPocket(db, 'Tabungan', { is_daily: false });
    await seedIncome(db, { [tabungan.id]: 1_000_000 });
    await seedGoal(db, 'Sepeda', { target_amount: 1_200_000, due_date: '2027-02-15' });
    await seedGoal(db, 'Laptop baru', { target_amount: 9_000_000, due_date: '2027-02-20' });

    await user.click(await screen.findByRole('button', { name: 'Sisihkan ke Sepeda' }));
    const bike = await screen.findByRole('dialog', { name: 'Sisihkan ke Sepeda' });
    expect(within(bike).getByLabelText('Nominal')).toHaveValue('Rp600.000');
    await user.click(within(bike).getByRole('button', { name: 'Batal' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await user.click(screen.getByRole('button', { name: 'Sisihkan ke Laptop baru' }));
    const laptop = await screen.findByRole('dialog', { name: 'Sisihkan ke Laptop baru' });
    expect(within(laptop).getByLabelText('Nominal')).toHaveValue('');
  });

  it('target yang sudah tercapai: uangnya dianggap sudah dipakai', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/finance/goals');
    await enableFinance(db);
    const tabungan = await seedPocket(db, 'Tabungan', { is_daily: false });
    await seedIncome(db, { [tabungan.id]: 2_000_000 });
    const goal = await seedGoal(db, 'Sepeda', { target_amount: 1_000_000 });
    await repoOf(db, 'finance_transfers').create({
      from_pocket_id: tabungan.id,
      to_pocket_id: null,
      to_goal_id: goal.id,
      amount: 1_000_000,
      kind: 'manual',
      period_start: '2026-12-25',
      note: null,
    });
    expect(await screen.findByText('Sudah terkumpul')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tandai tercapai' }));
    await user.click(await screen.findByRole('button', { name: /1 target tercapai/ }));
    await user.click(await screen.findByRole('button', { name: 'Sepeda' }));
    const edit = await screen.findByRole('dialog', { name: 'Ubah target' });
    await user.click(within(edit).getByRole('button', { name: 'Hapus' }));
    const ask = await screen.findByRole('alertdialog');
    expect(ask).toHaveTextContent('Uangnya sudah dipakai, jadi tidak kembali ke pos.');
    await user.click(within(ask).getByRole('button', { name: 'Hapus' }));
    await waitFor(async () => expect(await live(db, 'finance_goals')).toHaveLength(0));
    expect(await live(db, 'finance_transfers')).toHaveLength(1);
  });
});

it('navigasi utama (sidebar & bawah) menampilkan Keuangan', async () => {
  await renderApp('/');
  const navs = await screen.findAllByRole('navigation', { name: 'Navigasi utama' });
  for (const nav of navs) {
    expect(within(nav).getByRole('link', { name: 'Keuangan' })).toBeInTheDocument();
  }
});
