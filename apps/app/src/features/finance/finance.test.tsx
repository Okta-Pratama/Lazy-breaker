import { addDays, newId, periodOf, previousPeriodStart, toLocalDay } from '@lazy-breaker/core';
import { createRepository, type LazyBreakerDb } from '@lazy-breaker/db';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp, TEST_USER } from '@/test/render-app';

const deps = () => ({ now: Date.now, newId, userId: () => TEST_USER });
const TZ = 'Asia/Jakarta';
const todayLocal = () => toLocalDay(new Date(), TZ);

async function enableFinance(db: LazyBreakerDb, finance: Record<string, unknown> = {}) {
  await createRepository(db, 'user_settings', deps()).update(TEST_USER, {
    finance: { enabled: true, payday: 25, salaryAmount: 8_000_000, ...finance },
  });
}

async function seedPocket(db: LazyBreakerDb, name: string, extra: Record<string, unknown> = {}) {
  return createRepository(db, 'finance_pockets', deps()).create({
    parent_id: null,
    name,
    color: 'blue',
    rule: 'percent',
    rule_value: 10_000,
    priority: 0,
    is_daily: true,
    due_day: null,
    rollover: 'carry',
    rollover_goal_id: null,
    is_archived: false,
    ...extra,
  });
}

const live = async <T extends { deleted_at: string | null }>(rows: Promise<T[]>) =>
  (await rows).filter((r) => r.deleted_at === null);

describe('Keuangan', () => {
  it('pertama kali: atur gajian → templat pos → catat gaji → terbagi 50/20/20/10', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/finance');
    await user.clear(await screen.findByLabelText('Tanggal gajian'));
    await user.type(screen.getByLabelText('Tanggal gajian'), '25');
    await user.type(screen.getByLabelText('Gaji per bulan'), '8000000');
    await user.click(screen.getByRole('button', { name: 'Mulai pakai Keuangan' }));

    await user.click(await screen.findByRole('button', { name: 'Catat Rp8.000.000' }));
    await waitFor(async () =>
      expect(await live(db.rows('finance_incomes').toArray())).toHaveLength(1),
    );
    const [income] = await live(db.rows('finance_incomes').toArray());
    const pockets = await live(db.rows('finance_pockets').toArray());
    expect(pockets).toHaveLength(7);
    const byName = (name: string) => pockets.find((p) => p.name === name)?.id ?? '';
    expect(income?.allocation[byName('Kebutuhan')]).toBe(4_000_000);
    expect(income?.allocation[byName('Tabungan')]).toBe(1_600_000);
    expect(income?.allocation[byName('Sedekah')]).toBe(800_000);
    expect(income?.allocation[byName('Makan')]).toBe(2_400_000);
    expect(income?.period_start).toBe(periodOf(todayLocal(), 25).start);

    const remaining = await screen.findByRole('region', { name: 'Sisa uang periode ini' });
    expect(within(remaining).getByText('Rp8.000.000')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Catat Rp8.000.000' })).not.toBeInTheDocument();
  });

  it('catat pengeluaran dengan keypad: pratinjau sisa, lalu sisa pos berkurang', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/finance');
    await enableFinance(db);
    const makan = await seedPocket(db, 'Makan');
    await createRepository(db, 'finance_incomes', deps()).create({
      amount: 1_000_000,
      received_on: todayLocal(),
      period_start: periodOf(todayLocal(), 25).start,
      kind: 'other',
      note: null,
      allocation: { [makan.id]: 1_000_000 },
    });

    await user.click(await screen.findByRole('link', { name: 'Catat pengeluaran' }));
    const keypad = await screen.findByRole('group', { name: 'Keypad nominal' });
    for (const key of ['2', '5', '000'])
      await user.click(within(keypad).getByRole('button', { name: key }));
    await user.click(screen.getByRole('radio', { name: /Makan/ }));
    expect(screen.getByRole('status')).toHaveTextContent('Sisa setelah ini Rp975.000');
    await user.click(screen.getByRole('button', { name: 'Simpan pengeluaran' }));

    await waitFor(async () =>
      expect(await live(db.rows('finance_expenses').toArray())).toHaveLength(1),
    );
    const [expense] = await live(db.rows('finance_expenses').toArray());
    expect(expense).toMatchObject({ pocket_id: makan.id, amount: 25_000 });
    expect(await screen.findByText('Terpakai Rp25.000 dari Rp1.000.000')).toBeInTheDocument();
  });

  it('Hari Ini menampilkan sisa uang bulan ini dan tautan catat pengeluaran', async () => {
    const { db } = await renderApp('/');
    const section = await screen.findByRole('region', { name: 'Sejauh ini' });
    expect(within(section).queryByText('Uang bulan ini')).toBeNull();
    await enableFinance(db);
    const makan = await seedPocket(db, 'Makan');
    await createRepository(db, 'finance_incomes', deps()).create({
      amount: 1_000_000,
      received_on: todayLocal(),
      period_start: periodOf(todayLocal(), 25).start,
      kind: 'other',
      note: null,
      allocation: { [makan.id]: 1_000_000 },
    });
    expect(await within(section).findByText('Uang bulan ini')).toBeInTheDocument();
    expect(await within(section).findByText('Sisa Rp1.000.000')).toBeInTheDocument();
    expect(within(section).getByRole('link', { name: 'Catat pengeluaran' })).toHaveAttribute(
      'href',
      '/finance/expense/new',
    );
  });

  it('pengeluaran tanpa nominal atau pos ditolak dengan pesan', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/finance/expense/new');
    await enableFinance(db);
    await seedPocket(db, 'Makan');
    await user.click(await screen.findByRole('button', { name: 'Simpan pengeluaran' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Isi nominal lebih dari Rp0.');
    expect(await db.rows('finance_expenses').count()).toBe(0);
  });

  it('atur aturan: total persen bukan 100% tidak bisa disimpan', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/finance/rules');
    await enableFinance(db);
    const pocket = await seedPocket(db, 'Semua');
    await user.click(await screen.findByRole('button', { name: 'Tambah pos' }));
    const [, newName] = screen.getAllByLabelText('Nama pos');
    const [firstPercent, newPercent] = screen.getAllByLabelText('Persen');
    if (!newName || !firstPercent || !newPercent) throw new Error('formulir pos baru tidak muncul');
    await user.type(newName, 'Tabungan');
    await user.type(newPercent, '20');
    await user.click(screen.getByRole('button', { name: 'Simpan aturan' }));
    expect(await screen.findByText(/Total persen pos utama 120%/)).toBeInTheDocument();
    expect(await live(db.rows('finance_pockets').toArray())).toHaveLength(1);

    await user.clear(firstPercent);
    await user.type(firstPercent, '80');
    await user.click(screen.getByRole('button', { name: 'Simpan aturan' }));
    await waitFor(async () =>
      expect(await live(db.rows('finance_pockets').toArray())).toHaveLength(2),
    );
    expect((await db.rows('finance_pockets').get(pocket.id))?.rule_value).toBe(8000);
  });

  it('periode baru: penutupan periode lalu ditulis sekali (minus terbawa)', async () => {
    const { db } = await renderApp('/finance');
    await enableFinance(db, { salaryAmount: null });
    const makan = await seedPocket(db, 'Makan');
    const current = periodOf(todayLocal(), 25).start;
    const previous = previousPeriodStart(current, 25);
    await createRepository(db, 'finance_incomes', deps()).create({
      amount: 100_000,
      received_on: previous,
      period_start: previous,
      kind: 'other',
      note: null,
      allocation: { [makan.id]: 100_000 },
    });
    await createRepository(db, 'finance_expenses', deps()).create({
      pocket_id: makan.id,
      amount: 130_000,
      spent_at: new Date(`${previous}T05:00:00Z`).toISOString(),
      note: null,
    });

    await waitFor(
      async () => {
        const rows = await live(db.rows('finance_transfers').toArray());
        expect(rows).toMatchObject([
          {
            kind: 'rollover',
            from_pocket_id: makan.id,
            to_pocket_id: makan.id,
            amount: -30_000,
            period_start: current,
          },
        ]);
      },
      { timeout: 5000 },
    );
    expect(await screen.findByText('Lewat batas Rp30.000')).toBeInTheDocument();
  });

  it('mengganti tanggal gajian: gaji yang sudah tercatat tetap terhitung, tidak diminta ulang', async () => {
    const { db } = await renderApp('/finance');
    await enableFinance(db, { payday: 1 });
    const makan = await seedPocket(db, 'Makan');
    // Tercatat dengan tanggal gajian lama: period_start bukan awal periode gajian tgl 1.
    const oldStart = addDays(periodOf(todayLocal(), 1).start, 1);
    await createRepository(db, 'finance_incomes', deps()).create({
      amount: 1_000_000,
      received_on: oldStart,
      period_start: oldStart,
      kind: 'other',
      note: null,
      allocation: { [makan.id]: 1_000_000 },
    });
    const remaining = await screen.findByRole('region', { name: 'Sisa uang periode ini' });
    expect(
      await within(remaining).findByText('Masuk Rp1.000.000 · terpakai Rp0'),
    ).toBeInTheDocument();
  });

  it('gaji yang dicatat ulang di periode yang sama menimpa baris lama, bukan menggandakan', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/finance/income?kind=salary');
    await enableFinance(db);
    await seedPocket(db, 'Semua');
    const save = await screen.findByRole('button', { name: 'Simpan pemasukan' });
    await waitFor(() =>
      expect(screen.getByText(/Dihitung sebagai gaji periode/)).toBeInTheDocument(),
    );
    await user.click(save);
    await waitFor(async () =>
      expect(await live(db.rows('finance_incomes').toArray())).toHaveLength(1),
    );
    const amount = screen.getByLabelText('Nominal');
    await user.clear(amount);
    await user.type(amount, '9000000');
    expect(
      await screen.findByText(/sudah tercatat; menyimpan akan menggantinya/),
    ).toBeInTheDocument();
    await user.click(save);
    await waitFor(async () => {
      const rows = await live(db.rows('finance_incomes').toArray());
      expect(rows).toHaveLength(1);
      expect(rows[0]?.amount).toBe(9_000_000);
    });
  });

  it('navigasi utama (sidebar & bawah) menampilkan Keuangan', async () => {
    await renderApp('/');
    const navs = await screen.findAllByRole('navigation', { name: 'Navigasi utama' });
    for (const nav of navs) {
      expect(within(nav).getByRole('link', { name: 'Keuangan' })).toBeInTheDocument();
    }
  });
});
