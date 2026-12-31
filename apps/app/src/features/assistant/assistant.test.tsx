import type { AssistantReply, MoneyReply, PlanItem } from '@lazy-breaker/core';
import type { LazyBreakerDb } from '@lazy-breaker/db';
import type { FakeAssistantRemote } from '@lazy-breaker/db/testing';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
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

const seed = async (db: LazyBreakerDb, plans: boolean | null = null) => {
  await enableFinance(db);
  await seedPocket(db, 'Makan', { rule_value: 6_000 });
  await seedPocket(db, 'Kos', { rule_value: 4_000, is_daily: false });
  await repoOf(db, 'user_settings').update(TEST_USER, { assistant: { enabled: true, plans } });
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
    expect(await screen.findByText(/dibaca petugas Google/)).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Nyalakan' }));
    expect(await screen.findByRole('textbox', { name: 'Tulis catatanmu' })).toBeInTheDocument();
    expect((await db.rows('user_settings').get(TEST_USER))?.assistant).toEqual({
      enabled: true,
      plans: null,
      google: true,
    });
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
            options: [],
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
    await repoOf(db, 'user_settings').update(TEST_USER, {
      assistant: { enabled: true, plans: null },
    });
    expect(await screen.findByRole('link', { name: 'Buka Keuangan' })).toHaveAttribute(
      'href',
      '/finance',
    );
  });
});

/** Asisten yang sudah boleh mencatat tugas, jadwal, dan alarm. */
const openPlans = async (
  setup: (assistant: FakeAssistantRemote) => void = () => undefined,
  options: { finance?: boolean; plans?: boolean | null } = {},
) => {
  const app = await renderApp('/assistant', {
    setupAssistant: (a) => {
      a.current = { ...a.current, plans: true };
      setup(a);
    },
  });
  const plans = options.plans === undefined ? true : options.plans;
  if (options.finance === false) {
    await repoOf(app.db, 'user_settings').update(TEST_USER, {
      assistant: { enabled: true, plans },
    });
  } else await seed(app.db, plans);
  return app;
};
const item = (extra: Partial<PlanItem>): PlanItem => ({
  kind: 'task',
  title: 'Tugas',
  day: null,
  weekly: [],
  time: null,
  end: null,
  column: null,
  ...extra,
});
const drafts = (plans: PlanItem[], money: MoneyReply[] = []) => ({
  kind: 'reply' as const,
  reply: { type: 'drafts' as const, plans, money },
});
const PLANS = { name: 'Rancangan yang belum disimpan' };

describe('Asisten: tugas, jadwal, dan alarm', () => {
  it('kalimat singkat dibaca tanpa AI, disimpan setelah Simpan, bisa diurungkan', async () => {
    const user = userEvent.setup();
    const { db, assistant } = await openPlans();
    await write(user, 'alarm besok jam 5');
    const result = await screen.findByRole('group', PLANS);
    expect(within(result).getByText('05.00')).toBeInTheDocument();
    expect(within(result).getByText(/Berbunyi di HP setelah/)).toBeInTheDocument();
    expect(await live(db, 'wake_alarms')).toHaveLength(0);
    await user.click(within(result).getByRole('button', { name: 'Simpan' }));
    expect(
      await screen.findByText(/^Tersimpan: alarm Selasa, 29\sDesember, 05\.00$/),
    ).toBeVisible();
    expect(await live(db, 'wake_alarms')).toMatchObject([
      { alarm_time: '05:00', once_date: '2026-12-29', repeat_days: [], is_enabled: true },
    ]);
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    await waitFor(async () => expect(await live(db, 'wake_alarms')).toHaveLength(0));
    expect(assistant.requests).toHaveLength(0);
  });

  it('beberapa hal sekaligus: satu Simpan semua, satu Urungkan', async () => {
    const user = userEvent.setup();
    const { db, assistant } = await openPlans((a) =>
      a.answers.push(
        drafts([
          item({ title: 'Topologi IoT', day: '2027-01-08' }),
          item({ title: 'Akuisisi data', day: '2027-01-11' }),
          item({
            kind: 'event',
            title: 'Kuliah basis data',
            weekly: [2],
            day: '2026-12-29',
            time: '08:00',
            end: '10:00',
          }),
          item({ kind: 'alarm', title: '', weekly: [2], time: '06:00' }),
        ]),
      ),
    );
    await write(user, 'ada dua tugas iot dan kuliah basis data, tolong catat semuanya ya');
    const result = await screen.findByRole('group', PLANS);
    expect(within(result).getAllByRole('listitem')).toHaveLength(4);
    expect(within(result).getByText(/Tugas, tenggat Jumat, 8\sJanuari/)).toBeInTheDocument();
    await user.click(within(result).getByRole('button', { name: 'Simpan semua' }));
    await screen.findByText('Tersimpan: 2 tugas, 1 jadwal, dan 1 alarm');
    const cards = await live(db, 'cards');
    expect(cards.map((c) => c.title).sort()).toEqual(['Akuisisi data', 'Topologi IoT']);
    expect(await live(db, 'boards')).toHaveLength(1);
    // Jam bawaan tenggat: akhir hari, di zona waktu pengguna.
    expect(cards.find((c) => c.title === 'Topologi IoT')?.due_at).toBe('2027-01-08T16:59:00.000Z');
    // Asisten tidak pernah memasang kunci aplikasi.
    expect(await live(db, 'events')).toMatchObject([
      { title: 'Kuliah basis data', category: 'kuliah', guard_mode: 'none' },
    ]);
    expect(assistant.requests[0]).toMatchObject({ plans: true, money: true, clock: '10:00' });

    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    await waitFor(async () => {
      for (const table of ['cards', 'events', 'wake_alarms'] as const) {
        expect(await live(db, table)).toHaveLength(0);
      }
    });
  });

  it('yang salah bisa diubah atau dibuang sebelum disimpan', async () => {
    const user = userEvent.setup();
    const { db } = await openPlans((a) =>
      a.answers.push(drafts([item({ title: 'Bayar kos' }), item({ title: 'Salah baca' })])),
    );
    await write(user, 'tolong catat dua hal yang tadi kubicarakan');
    await user.click(await screen.findByRole('button', { name: 'Buang Salah baca' }));
    await user.click(screen.getByRole('button', { name: 'Ubah Bayar kos' }));
    const title = screen.getByRole('textbox', { name: 'Nama' });
    await user.clear(title);
    await user.type(title, 'Bayar listrik');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await screen.findByText('Tersimpan: Bayar listrik, tanpa tenggat');
    expect(await live(db, 'cards')).toMatchObject([{ title: 'Bayar listrik', due_at: null }]);
  });

  it('waktu yang sudah lewat ditandai dan tidak bisa disimpan', async () => {
    const user = userEvent.setup();
    const { db } = await openPlans((a) =>
      a.answers.push(drafts([item({ title: 'Laporan', day: '2026-12-01' })])),
    );
    await write(user, 'tolong ingat laporan yang awal desember itu');
    expect(await screen.findByText(/Waktunya sudah lewat/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByRole('textbox', { name: 'Nama' })).toBeInTheDocument();
    expect(await live(db, 'cards')).toHaveLength(0);
  });

  it('jam yang meragukan ditanyakan, jawabannya cukup diketuk', async () => {
    const user = userEvent.setup();
    const { assistant } = await openPlans();
    await write(user, 'belajar basis data jam 3');
    expect(await screen.findByText('Jam 3 pagi atau jam 3 sore?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '15.00' }));
    expect(await screen.findByRole('group', PLANS)).toHaveTextContent('15.00 sampai 16.00');
    expect(screen.queryByRole('button', { name: '03.00' })).not.toBeInTheDocument();
    expect(assistant.requests).toHaveLength(0);
  });

  it('permintaan menghapus ditolak di perangkat', async () => {
    const user = userEvent.setup();
    const { assistant } = await openPlans();
    await write(user, 'hapus semua tugas minggu ini');
    expect(await screen.findByText(/Aku tidak bisa menghapus/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Buka Tugas' })).toHaveAttribute(
      'href',
      '/focus?view=boards',
    );
    expect(assistant.requests).toHaveLength(0);
  });

  it('tanpa Keuangan tetap bisa dipakai, dan nama posnya tidak dikirim', async () => {
    const user = userEvent.setup();
    const { assistant } = await openPlans((a) => a.answers.push(drafts([item({ title: 'A' })])), {
      finance: false,
    });
    await write(user, 'makan siang 25rb');
    expect(await screen.findByText(/Siapkan Keuangan dulu/)).toBeInTheDocument();
    await write(user, 'tolong catat yang tadi itu dong');
    await screen.findByRole('group', PLANS);
    expect(assistant.requests).toMatchObject([{ money: false, pockets: [], plans: true }]);
  });

  it('uang dalam kalimat campuran jadi rancangan sendiri', async () => {
    const user = userEvent.setup();
    const money = draft().reply;
    await openPlans((a) => a.answers.push(drafts([item({ title: 'Beli buku' })], [money])));
    await write(user, 'tolong catat belanja tadi dan ingatkan beli buku nanti');
    expect(await screen.findByRole('group', PLANS)).toBeInTheDocument();
    expect(screen.getByText('Rp87.500')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Simpan' })).toHaveLength(2);
  });

  it('pengguna lama ditanya sekali lagi; menolak berarti nama kolomnya tidak pernah dikirim', async () => {
    const user = userEvent.setup();
    const { db, assistant } = await openPlans((a) => a.answers.push(draft()), { plans: null });
    expect(
      await screen.findByRole('heading', { name: 'Asisten kini bisa mencatat lebih banyak' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tetap untuk uang saja' }));
    await write(user, 'belanja 87.500 di toko segar kemarin sore bareng teman');
    expect((await db.rows('user_settings').get(TEST_USER))?.assistant).toEqual({
      enabled: true,
      plans: false,
      google: false,
    });
    for (const request of assistant.requests) {
      expect(request).toMatchObject({ plans: false, columns: [] });
    }
  });

  it('pesan habis: ajakan donasi muncul di web, tidak di Android', async () => {
    const setupAssistant = (a: FakeAssistantRemote) => {
      a.current = { ...a.current, plans: true, messagesUsed: a.current.messagesPerDay };
    };
    const web = await renderApp('/assistant', { setupAssistant });
    await seed(web.db, true);
    expect(
      await screen.findByRole('heading', { name: 'Jatah pesan hari ini habis' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Hubungi Okta' })).toHaveAttribute(
      'href',
      'https://oktapratama.my.id/#footer',
    );
    cleanup();
    const phone = await renderApp('/assistant', { setupAssistant, kind: 'android' });
    await seed(phone.db, true);
    await screen.findByRole('heading', { name: 'Jatah pesan hari ini habis' });
    expect(screen.queryByRole('link', { name: /Hubungi Okta|donasi/ })).not.toBeInTheDocument();
  });
});

describe('Jatah Asisten', () => {
  it('admin membuka kemampuan dan melihat jatah perorangan', async () => {
    const user = userEvent.setup();
    const { assistant } = await renderApp('/settings/limits', {
      setupBooks: ({ catalog }) => (catalog.admin = true),
      setupAssistant: (a) =>
        (a.people = [{ id: TEST_USER, name: 'Rani', photosPerDay: 10, messagesPerDay: 20 }]),
    });
    expect(await screen.findByRole('link', { name: 'Rani' })).toHaveAttribute(
      'href',
      `/settings/users/${TEST_USER}`,
    );
    expect(screen.getByText('10 foto dan 20 pesan setiap hari')).toBeInTheDocument();
    const plans = screen.getByRole('group', { name: 'Tugas, jadwal, dan alarm' });
    await user.click(within(plans).getByRole('radio', { name: 'Semua orang' }));
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(() =>
      expect(assistant.saved).toMatchObject({ moneyAccess: 'all', plansAccess: 'all' }),
    );
  });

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
