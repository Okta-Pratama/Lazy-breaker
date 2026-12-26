import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  enableFinance,
  live,
  seedExpense,
  seedGoal,
  seedIncome,
  seedPocket,
} from '@/test/finance-data';
import { renderApp, TEST_USER } from '@/test/render-app';

const NOW = new Date('2026-12-28T03:00:00Z');
const later = (minutes: number) => vi.setSystemTime(NOW.getTime() + minutes * 60_000);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  return () => vi.useRealTimers();
});

/** Makan 60%, Hiburan 40%; Rp1.000.000 sudah masuk bulan ini dan Rp50.000 keluar dari Hiburan. */
async function setup(path = '/finance/rules') {
  const user = userEvent.setup();
  const app = await renderApp(path);
  await enableFinance(app.db);
  const makan = await seedPocket(app.db, 'Makan', { rule_value: 6000, priority: 0 });
  const hiburan = await seedPocket(app.db, 'Hiburan', {
    rule_value: 4000,
    priority: 1,
    is_daily: false,
  });
  await seedIncome(app.db, { [makan.id]: 600_000, [hiburan.id]: 400_000 });
  await seedExpense(app.db, hiburan.id, 50_000);
  later(1);
  return { user, ...app, makan, hiburan };
}
const percent = (name: string) => screen.findByLabelText(`Persen untuk ${name}`);
const save = () => screen.getByRole('button', { name: 'Simpan' });
const askWhen = () => screen.findByRole('alertdialog', { name: 'Berlaku mulai kapan?' });

describe('Pembagian uang', () => {
  it('yang belum 100% tidak bisa disimpan; "Sesuaikan yang lain" merapikannya', async () => {
    const { user, db, makan, hiburan } = await setup();
    await user.clear(await percent('Makan'));
    await user.type(await percent('Makan'), '70');
    expect(screen.getByRole('status')).toHaveTextContent('Kelebihan 10%');
    await user.click(save());
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect((await db.rows('finance_pockets').get(makan.id))?.rule_value).toBe(6000);

    await user.click(screen.getByRole('button', { name: 'Sesuaikan yang lain' }));
    expect(await percent('Makan')).toHaveValue('70');
    expect(await percent('Hiburan')).toHaveValue('30');
    expect(screen.getByRole('status')).toHaveTextContent('Sudah terbagi habis');

    await user.click(save());
    await user.click(within(await askWhen()).getByRole('button', { name: 'Bagi ulang bulan ini' }));
    expect(await screen.findByText('Pembagian uang tersimpan')).toBeInTheDocument();
    expect((await db.rows('finance_pockets').get(hiburan.id))?.rule_value).toBe(3000);
    expect(await live(db, 'finance_incomes')).toMatchObject([
      { allocation: { [makan.id]: 700_000, [hiburan.id]: 300_000 } },
    ]);

    // Satu Urungkan mengembalikan pos dan pembagian bulan ini sekaligus.
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    await waitFor(async () =>
      expect(await live(db, 'finance_incomes')).toMatchObject([
        { allocation: { [makan.id]: 600_000, [hiburan.id]: 400_000 } },
      ]),
    );
    expect((await db.rows('finance_pockets').get(makan.id))?.rule_value).toBe(6000);
  });

  it('"Mulai uang masuk berikutnya" tidak menyentuh yang sudah dibagi', async () => {
    const { user, db, makan, hiburan } = await setup();
    await user.clear(await percent('Makan'));
    await user.type(await percent('Makan'), '50');
    await user.click(screen.getByRole('button', { name: 'Sesuaikan yang lain' }));
    await user.click(save());
    await user.click(
      within(await askWhen()).getByRole('button', { name: 'Mulai uang masuk berikutnya' }),
    );
    await waitFor(async () =>
      expect((await db.rows('finance_pockets').get(makan.id))?.rule_value).toBe(5000),
    );
    expect(await live(db, 'finance_incomes')).toMatchObject([
      { allocation: { [makan.id]: 600_000, [hiburan.id]: 400_000 } },
    ]);
  });

  it('pos baru dibuat di lembarnya, dan nama yang kosong ditunjukkan', async () => {
    const { user, db } = await setup();
    await user.click(await screen.findByRole('button', { name: 'Pos baru' }));
    const sheet = await screen.findByRole('dialog', { name: 'Pos baru' });
    await user.type(within(sheet).getByLabelText('Bagian (%)'), '20');
    await user.click(within(sheet).getByRole('button', { name: 'Selesai' }));
    expect(
      await within(sheet).findByText('Isi nama pos (maksimal 40 karakter).'),
    ).toBeInTheDocument();
    await user.type(within(sheet).getByLabelText('Nama pos'), 'Tabungan');
    await user.click(within(sheet).getByRole('button', { name: 'Selesai' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    expect(await percent('Tabungan')).toHaveValue('20');
    expect(screen.getByRole('status')).toHaveTextContent('Kelebihan 20%');
    await user.click(screen.getByRole('button', { name: 'Sesuaikan yang lain' }));
    await user.click(save());
    await user.click(within(await askWhen()).getByRole('button', { name: 'Bagi ulang bulan ini' }));
    await waitFor(async () => expect(await live(db, 'finance_pockets')).toHaveLength(3));
    const total = (await live(db, 'finance_pockets')).reduce((sum, p) => sum + p.rule_value, 0);
    expect(total).toBe(10_000);
  });

  it('mengarsipkan pos menanyakan ke mana isinya, dan posnya bisa dikembalikan', async () => {
    const { user, db, router, makan, hiburan } = await setup('/finance');
    await router.navigate(`/finance/rules?pocket=${hiburan.id}`);
    const sheet = await screen.findByRole('dialog', { name: 'Hiburan' });
    await user.click(within(sheet).getByRole('button', { name: 'Arsipkan' }));
    const ask = await screen.findByRole('dialog', { name: 'Arsipkan Hiburan?' });
    expect(within(ask).getByLabelText('Pindahkan isinya, Rp350.000, ke')).toHaveValue(makan.id);
    await user.click(within(ask).getByRole('button', { name: 'Arsipkan' }));
    expect(await screen.findByRole('button', { name: /1 pos diarsipkan/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sesuaikan yang lain' }));
    await user.click(save());
    await user.click(
      within(await askWhen()).getByRole('button', { name: 'Mulai uang masuk berikutnya' }),
    );
    await waitFor(async () =>
      expect(await live(db, 'finance_transfers')).toMatchObject([
        { from_pocket_id: hiburan.id, to_pocket_id: makan.id, amount: 350_000 },
      ]),
    );
    const remaining = await screen.findByRole('region', { name: 'Sisa uang' });
    expect(await within(remaining).findByText('Sisa Rp950.000')).toBeInTheDocument();

    await router.navigate('/finance/rules');
    await user.click(await screen.findByRole('button', { name: /1 pos diarsipkan/ }));
    await user.click(await screen.findByRole('button', { name: 'Kembalikan Hiburan' }));
    expect(await percent('Hiburan')).toHaveValue('40');
  });

  it('meninggalkan halaman dengan perubahan yang belum disimpan ditanyakan dulu', async () => {
    const { user, router } = await setup();
    await user.clear(await percent('Makan'));
    await user.type(await percent('Makan'), '10');
    await user.click(screen.getByRole('button', { name: 'Batal' }));
    const ask = await screen.findByRole('alertdialog', { name: 'Buang perubahan?' });
    await user.click(within(ask).getByRole('button', { name: 'Lanjut mengubah' }));
    expect(router.state.location.pathname).toBe('/finance/rules');
    expect(await percent('Makan')).toHaveValue('10');
    await user.click(screen.getByRole('button', { name: 'Batal' }));
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Buang' }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe('/finance'));
  });

  it('ganti nama saja langsung tersimpan tanpa bertanya mulai kapan', async () => {
    const { user, db, makan } = await setup();
    await seedGoal(db, 'Laptop baru');
    await user.click(await screen.findByRole('button', { name: 'Makan' }));
    const sheet = await screen.findByRole('dialog', { name: 'Makan' });
    await user.clear(within(sheet).getByLabelText('Nama pos'));
    await user.type(within(sheet).getByLabelText('Nama pos'), 'Makan sehari-hari');
    await user.selectOptions(
      within(sheet).getByLabelText('Sisa di akhir bulan'),
      'Masuk ke target',
    );
    await user.click(within(sheet).getByRole('button', { name: 'Selesai' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(save());
    await waitFor(async () =>
      expect(await db.rows('finance_pockets').get(makan.id)).toMatchObject({
        name: 'Makan sehari-hari',
        rollover: 'to_goal',
      }),
    );
  });
});

describe('Laporan dan Pengaturan Keuangan', () => {
  it('Laporan: uang keluar paling banyak ke mana, dan pos yang lewat batas', async () => {
    const { user, db, router, makan } = await setup('/finance/report');
    await seedExpense(db, makan.id, 650_000);
    const where = await screen.findByRole('region', { name: 'Paling banyak keluar untuk' });
    expect(await within(where).findByText('93% dari uang keluar')).toBeInTheDocument();
    expect(within(where).getByText('Lewat Rp50.000')).toBeInTheDocument();
    const over = screen.getByRole('region', { name: 'Lewat batas' });
    expect(within(over).getByText('Makan')).toBeInTheDocument();
    expect(within(over).queryByText('Hiburan')).toBeNull();
    await user.click(within(where).getByRole('link', { name: 'Makan' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/finance/history'));
    expect(await screen.findByRole('button', { name: /^Makan, tampilkan/ })).toBeInTheDocument();
  });

  it('tanggal gajian baru tersimpan setelah isiannya ditinggalkan, dan bisa diurungkan', async () => {
    const { user, db } = await setup('/settings/finance');
    const payday = async () =>
      ((await db.rows('user_settings').get(TEST_USER))?.finance as { payday?: number }).payday;
    const field = await screen.findByLabelText('Tanggal gajian');
    await user.clear(field);
    await user.type(field, '10');
    expect(await payday()).toBe(25);
    await user.tab();
    expect(await screen.findByText('Pengaturan tersimpan')).toBeInTheDocument();
    expect(await payday()).toBe(10);
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    await waitFor(async () => expect(await payday()).toBe(25));
    await waitFor(() => expect(field).toHaveValue('25'));
  });

  it('pengingat memakai sakelar; jamnya muncul hanya saat catatan malam menyala', async () => {
    const { user, db } = await setup('/settings/finance');
    const evening = await screen.findByRole('switch', { name: 'Catatan malam' });
    const wasOn = evening.getAttribute('aria-checked') === 'true';
    if (wasOn) await user.click(evening);
    await waitFor(() => expect(screen.queryByLabelText('Jam catatan malam')).toBeNull());
    await user.click(evening);
    expect(await screen.findByLabelText('Jam catatan malam')).toBeInTheDocument();
    expect((await db.rows('user_settings').get(TEST_USER))?.finance).toMatchObject({
      eveningReminder: { enabled: true },
    });
  });
});
