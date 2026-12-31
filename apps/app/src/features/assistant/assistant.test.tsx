import type { AssistantReply } from '@lazy-breaker/core';
import type { LazyBreakerDb } from '@lazy-breaker/db';
import type { FakeAssistantRemote } from '@lazy-breaker/db/testing';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { enableFinance, live, repoOf, seedPocket } from '@/test/finance-data';
import { renderApp, TEST_USER } from '@/test/render-app';
import { fitPhoto } from './lib/shrink-photo';
import { useThread } from './lib/thread';

const NOW = new Date('2026-12-28T03:00:00Z');
const PHOTO = 'data:image/jpeg;base64,/9j/AAAA';
vi.mock('./lib/shrink-photo', async (original) => ({
  ...(await original<typeof import('./lib/shrink-photo')>()),
  // jsdom tidak punya canvas; pengecilannya sendiri dicek lewat `fitPhoto`.
  shrinkPhoto: () => Promise.resolve(PHOTO),
}));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  useThread.setState({ owner: null, entries: [], thinking: false });
  return () => vi.useRealTimers();
});

const seed = async (db: LazyBreakerDb) => {
  await enableFinance(db);
  await seedPocket(db, 'Makan', { rule_value: 6_000 });
  await seedPocket(db, 'Kos', { rule_value: 4_000, is_daily: false });
  await repoOf(db, 'user_settings').update(TEST_USER, { assistant: { enabled: true } });
};
const draft = (extra: Partial<Extract<AssistantReply, { type: 'draft' }>> = {}) => ({
  kind: 'reply' as const,
  reply: {
    type: 'draft' as const,
    kind: 'out' as const,
    amount: 87_500,
    note: 'Belanja di Toko Segar',
    pocket: 1,
    day: '2026-12-27',
    salary: false,
    ...extra,
  },
});
const open = async (setupAssistant: (assistant: FakeAssistantRemote) => void = () => undefined) => {
  const app = await renderApp('/assistant', { setupAssistant });
  await seed(app.db);
  return app;
};
const write = async (user: ReturnType<typeof userEvent.setup>, text: string) => {
  await user.type(
    await screen.findByRole('textbox', { name: 'Tulis catatanmu' }),
    `${text}{Enter}`,
  );
};
const sendPhoto = async (user: ReturnType<typeof userEvent.setup>) => {
  await screen.findByRole('textbox', { name: 'Tulis catatanmu' });
  const picker = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!picker) throw new Error('pemilih foto tidak ada');
  await user.upload(picker, new File(['x'], 'struk.jpg', { type: 'image/jpeg' }));
  await screen.findByRole('button', { name: 'Hapus foto' });
  await user.click(screen.getByRole('button', { name: 'Kirim' }));
};

describe('Asisten', () => {
  it('mati sejak awal, dan baru menyala setelah disetujui', async () => {
    const user = userEvent.setup();
    const { db, assistant } = await renderApp('/assistant');
    await enableFinance(db);
    expect(await screen.findByRole('heading', { name: 'Nyalakan Asisten?' })).toBeInTheDocument();
    expect(
      await screen.findByText(/AriaRouter dan DeepSeek bisa menyimpan datanya di luar Indonesia/),
    ).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Nyalakan' }));
    expect(await screen.findByRole('textbox', { name: 'Tulis catatanmu' })).toBeInTheDocument();
    expect((await db.rows('user_settings').get(TEST_USER))?.assistant).toEqual({ enabled: true });
    expect(assistant.requests).toHaveLength(0);
  });

  it('kalimat sederhana tanpa AI: disimpan setelah Simpan, bisa diurungkan', async () => {
    const user = userEvent.setup();
    const { db, assistant } = await open();
    await write(user, 'makan siang 25rb');
    const result = await screen.findByRole('group', { name: 'Rancangan Uang keluar' });
    expect(within(result).getByText('Rp25.000')).toBeInTheDocument();
    expect(within(result).getByRole('combobox', { name: 'Pos' })).toHaveDisplayValue('Makan');
    expect(await live(db, 'finance_expenses')).toHaveLength(0);

    await user.click(within(result).getByRole('button', { name: 'Simpan' }));
    expect(
      await screen.findByText('Tersimpan: Makan siang, Rp25.000 dari pos Makan'),
    ).toBeInTheDocument();
    expect(await live(db, 'finance_expenses')).toMatchObject([{ amount: 25_000 }]);

    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    expect(await screen.findByRole('button', { name: 'Simpan' })).toBeInTheDocument();
    expect(await live(db, 'finance_expenses')).toHaveLength(0);
    expect(assistant.requests).toHaveLength(0);
  });

  it('foto struk: hanya nama pos yang ikut, hasilnya bisa diubah dulu', async () => {
    const user = userEvent.setup();
    const { db, assistant } = await open((a) => a.answers.push(draft()));
    await sendPhoto(user);
    expect(await screen.findByText('Rp87.500')).toBeInTheDocument();
    expect(screen.getByText('Cocokkan dulu jumlahnya dengan struk.')).toBeInTheDocument();
    expect(assistant.requests).toEqual([
      expect.objectContaining({ photo: PHOTO, history: [], today: '2026-12-28' }),
    ]);
    expect([...(assistant.requests[0]?.pockets ?? [])].sort()).toEqual(['Kos', 'Makan']);

    await user.click(screen.getByRole('button', { name: 'Ubah' }));
    const amount = screen.getByRole('textbox', { name: 'Uang keluar' });
    await user.clear(amount);
    await user.type(amount, '90000');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await screen.findByText(/^Tersimpan: Belanja di Toko Segar, Rp90\.000/);
    const [saved] = await live(db, 'finance_expenses');
    expect(saved).toMatchObject({ amount: 90_000, spent_at: '2026-12-27T05:00:00.000Z' });
  });

  it('pertanyaan AI dijawab dengan percakapan sebelumnya ikut', async () => {
    const user = userEvent.setup();
    const { assistant } = await open((a) =>
      a.answers.push(
        {
          kind: 'reply',
          reply: {
            type: 'ask',
            question: 'Totalnya 87.500 atau 100.000?',
            note: 'Toko',
            day: null,
          },
        },
        draft(),
      ),
    );
    await sendPhoto(user);
    expect(await screen.findByText('Totalnya 87.500 atau 100.000?')).toBeInTheDocument();
    await write(user, '87.500');
    expect(await screen.findByText('Rp87.500')).toBeInTheDocument();
    expect(assistant.requests[1]?.photo).toBeNull();
    expect(assistant.requests[1]?.history.map((h) => h.role)).toEqual(['user', 'assistant']);
  });

  it('jatah foto habis: tombol foto mati, menulis tetap bisa', async () => {
    const user = userEvent.setup();
    await open((a) => (a.current = { ...a.current, photosUsed: 5 }));
    expect(
      await screen.findByRole('heading', { name: 'Jatah foto hari ini sudah habis' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tambah foto' })).toBeDisabled();
    await write(user, 'makan 25rb');
    expect(await screen.findByRole('button', { name: 'Simpan' })).toBeInTheDocument();
  });

  it('gagal dibaca bisa dicoba lagi, dan tanpa jumlah tidak dikirim', async () => {
    const user = userEvent.setup();
    const { assistant } = await open((a) => a.answers.push({ kind: 'error' }, draft()));
    await write(user, 'halo');
    expect(await screen.findByText(/Tulis juga jumlahnya/)).toBeInTheDocument();
    expect(assistant.requests).toHaveLength(0);
    await sendPhoto(user);
    await user.click(await screen.findByRole('button', { name: 'Coba lagi' }));
    expect(await screen.findByText('Rp87.500')).toBeInTheDocument();
    // Pesan yang gagal diganti, bukan ditambah.
    expect(useThread.getState().entries.filter((e) => e.kind === 'me' && e.photo)).toHaveLength(1);
    expect(screen.queryByText(/Belum ada jawaban dari AI/)).not.toBeInTheDocument();
  });

  it('kunci ditolak: penyebabnya hanya disebut ke admin', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/assistant', {
      setupBooks: ({ catalog }) => (catalog.admin = true),
      setupAssistant: (a) => a.answers.push({ kind: 'bad_key' }),
    });
    await seed(db);
    await sendPhoto(user);
    expect(await screen.findByText(/Kunci AriaRouter ditolak/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Coba lagi' })).not.toBeInTheDocument();
  });

  it('pengguna biasa tidak diberi tahu soal kunci', async () => {
    const user = userEvent.setup();
    await open((a) => a.answers.push({ kind: 'bad_key' }));
    await sendPhoto(user);
    expect(await screen.findByText(/Asisten belum siap/)).toBeInTheDocument();
  });

  it('Keuangan belum disiapkan: diarahkan ke sana', async () => {
    const { db } = await renderApp('/assistant');
    await repoOf(db, 'user_settings').update(TEST_USER, { assistant: { enabled: true } });
    expect(await screen.findByRole('link', { name: 'Buka Keuangan' })).toHaveAttribute(
      'href',
      '/finance',
    );
  });
});

describe('Jatah Asisten', () => {
  it('admin mengubah jatah untuk semua orang', async () => {
    const user = userEvent.setup();
    const { assistant } = await renderApp('/settings/limits', {
      setupBooks: ({ catalog }) => (catalog.admin = true),
      setupAssistant: (a) =>
        (a.month = { costMicros: 310_000, photos: 212, messages: 640, users: 18 }),
    });
    expect(await screen.findByText('$0,31')).toBeInTheDocument();
    expect(screen.getByText('Batas $5, jadi masih sisa $4,69')).toBeInTheDocument();
    const save = screen.getByRole('button', { name: 'Simpan' });
    expect(save).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Kurangi Foto per orang' }));
    await user.click(save);
    await waitFor(() => expect(assistant.saved).toMatchObject({ photosPerDay: 4 }));
  });

  it('bukan admin: menunya tidak ada', async () => {
    await renderApp('/settings');
    expect(await screen.findByRole('link', { name: 'Asisten' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Jatah Asisten' })).not.toBeInTheDocument();
  });
});

it('fitPhoto mengecilkan tanpa mengubah perbandingan sisi', () => {
  expect(fitPhoto(800, 600)).toEqual({ width: 800, height: 600 });
  const big = fitPhoto(3000, 4000);
  expect(big.width * big.height).toBeLessThanOrEqual(1300 * 1300 + 4000);
  expect(big.width / big.height).toBeCloseTo(0.75, 2);
  expect(fitPhoto(500, 5000).height).toBe(2600);
});
