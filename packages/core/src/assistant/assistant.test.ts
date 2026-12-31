import { describe, expect, it, vi } from 'vitest';
import { costMicros, isPeakHour, RESERVED_MICROS } from './cost';
import { lastDayOfMonthNumber } from './draft';
import { handleAssistantRequest, type AssistantDeps, type AssistantReserve } from './handler';
import { assistantRest, canAsk, type AssistantStatus } from './limits';
import { PLANS_SYSTEM_PROMPT } from './plans-prompt';
import { ASSISTANT_SYSTEM_PROMPT, deepSeekBody } from './prompt';
import {
  assistantRequestSchema,
  checkPlansReply,
  checkReply,
  replyAsHistory,
  type AssistantRequest,
} from './request';

const PHOTO = 'data:image/jpeg;base64,/9j/4AAQ';
const request: AssistantRequest = {
  text: 'belanja kemarin',
  photo: null,
  history: [],
  pockets: ['Makan', 'Transport'],
  today: '2026-12-29',
  locale: 'id',
  money: true,
  plans: false,
  columns: [],
  clock: '10:00',
};
const draft = {
  type: 'draft',
  kind: 'out',
  amount: 87_500,
  note: 'Belanja di Toko Segar',
  pocket: 1,
  date: '2026-12-28',
  salary: false,
};
const check = (patch: object, photo: string | null = PHOTO) =>
  checkReply(JSON.stringify({ ...draft, ...patch }), { ...request, photo });

describe('checkReply', () => {
  it('menerima rancangan yang masuk akal', () => {
    expect(check({})).toEqual({
      type: 'draft',
      kind: 'out',
      amount: 87_500,
      note: 'Belanja di Toko Segar',
      pocket: 0,
      day: '2026-12-28',
      salary: false,
    });
  });

  it('menolak jumlah yang tidak masuk akal', () => {
    for (const amount of [0, -5, 12.5, 1e15]) {
      expect(check({ amount })).toEqual({ type: 'none', reason: 'unreadable' });
    }
    expect(check({ amount: 0 }, null)).toEqual({ type: 'none', reason: 'not_money' });
    expect(check({ amount: '87.500' })).toBeNull();
  });

  it('tanggal dan pos yang aneh diganti, bukan menggagalkan', () => {
    for (const date of ['2027-01-05', '2019-01-01', '2026-02-31', 'kemarin']) {
      expect(check({ date })).toMatchObject({ day: '2026-12-29' });
    }
    for (const pocket of [0, 3, -1, 'Makan', null]) {
      expect(check({ pocket })).toMatchObject({ pocket: null });
    }
    expect(check({ kind: 'in', pocket: 1, salary: true })).toMatchObject({
      pocket: null,
      salary: true,
    });
    expect(check({ salary: true })).toMatchObject({ salary: false });
  });

  it('membersihkan tulisan: nomor kartu dan karakter kendali dibuang', () => {
    expect(check({ note: 'Toko\n\u202e A 4111 1111 1111 1111' })).toMatchObject({
      note: 'Toko A',
    });
    expect(check({ note: 'x'.repeat(500) })).toMatchObject({ note: 'x'.repeat(200) });
  });

  it('pertanyaan, tidak terbaca, dan balasan rusak', () => {
    expect(checkReply('{"type":"ask","question":" Totalnya berapa? "}', request)).toEqual({
      type: 'ask',
      question: 'Totalnya berapa?',
      note: '',
      day: null,
      options: [],
    });
    const ask = checkReply(
      '{"type":"ask","question":"Berapa?","note":"Toko","date":"2026-12-28"}',
      request,
    );
    expect(ask).toMatchObject({ note: 'Toko', day: '2026-12-28' });
    if (ask) expect(JSON.parse(replyAsHistory(ask))).toMatchObject({ date: '2026-12-28' });
    expect(checkReply('{"type":"none","reason":"apa saja"}', request)).toEqual({
      type: 'none',
      reason: 'not_money',
    });
    for (const bad of ['', '   ', 'halo', '[]', '{"type":"delete_all"}']) {
      expect(checkReply(bad, request)).toBeNull();
    }
  });
});

describe('permintaan ke DeepSeek', () => {
  it('petunjuknya selalu sama di awal, yang berubah di pesan terakhir', () => {
    const body = deepSeekBody({ ...request, photo: PHOTO, text: '' }, 'deepseek-flash');
    expect(body.messages[0]).toEqual({ role: 'system', content: ASSISTANT_SYSTEM_PROMPT });
    expect(ASSISTANT_SYSTEM_PROMPT).toMatch(/json/);
    expect(ASSISTANT_SYSTEM_PROMPT).not.toContain(request.today);
    expect(body.thinking).toEqual({ type: 'disabled' });
    expect(body.messages.at(-1)?.content).toEqual([
      { type: 'image_url', image_url: { url: PHOTO } },
      { type: 'text', text: expect.stringContaining('2. Transport') as string },
    ]);
  });

  it('hanya menerima isi foto, bukan alamat', () => {
    const photo = (value: string) =>
      assistantRequestSchema.safeParse({ ...request, photo: value }).success;
    expect(photo(PHOTO)).toBe(true);
    expect(photo('https://contoh.test/struk.jpg')).toBe(false);
    expect(photo('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
    expect(assistantRequestSchema.safeParse({ ...request, text: '  ' }).success).toBe(false);
  });

  it('jawaban lama dikirim kembali dengan nomor pos yang sama', () => {
    const reply = check({});
    if (!reply) throw new Error('harus terbaca');
    expect(JSON.parse(replyAsHistory(reply))).toEqual(draft);
  });
});

// Jumat, 1 Januari 2027, 10.00.
const planning: AssistantRequest = {
  ...request,
  text: 'tugas dan jadwal',
  today: '2027-01-01',
  plans: true,
  columns: ['Rencana', 'Dikerjakan'],
};
const plansOf = (...items: object[]) =>
  checkPlansReply(JSON.stringify({ type: 'drafts', items }), planning);

describe('checkPlansReply', () => {
  const task = { do: 'task', title: 'Beli alat IOT', day: '2027-01-04', time: null, column: 2 };
  const event = {
    do: 'event',
    title: 'Kuliah Basis Data',
    day: null,
    weekly: [2],
    time: '08:00',
    end: '10:00',
  };
  const alarm = { do: 'alarm', title: '', day: null, weekly: [2], time: '06:00' };

  it('beberapa hal sekaligus, hari pertamanya dihitung sendiri', () => {
    expect(
      plansOf(task, event, alarm, { do: 'out', amount: 25_000, note: 'Makan', pocket: 1 }),
    ).toEqual({
      type: 'drafts',
      plans: [
        {
          kind: 'task',
          title: 'Beli alat IOT',
          day: '2027-01-04',
          weekly: [],
          time: null,
          end: null,
          column: 1,
        },
        {
          kind: 'event',
          title: 'Kuliah Basis Data',
          day: '2027-01-05',
          weekly: [2],
          time: '08:00',
          end: '10:00',
          column: null,
        },
        {
          kind: 'alarm',
          title: '',
          day: '2027-01-05',
          weekly: [2],
          time: '06:00',
          end: null,
          column: null,
        },
      ],
      money: [
        {
          type: 'draft',
          kind: 'out',
          amount: 25_000,
          note: 'Makan',
          pocket: 0,
          day: '2027-01-01',
          salary: false,
        },
      ],
    });
  });

  it('hari mulai yang salah hitung digeser ke hari yang benar', () => {
    expect(plansOf({ ...event, day: '2027-01-06' })).toMatchObject({
      plans: [{ day: '2027-01-12' }],
    });
    expect(plansOf({ ...event, day: '2020-01-01' })).toMatchObject({
      plans: [{ day: '2027-01-05' }],
    });
    // Jumat ini jam 8 sudah lewat.
    expect(plansOf({ ...event, weekly: [5] })).toMatchObject({ plans: [{ day: '2027-01-08' }] });
    expect(plansOf({ ...alarm, weekly: [], time: '05:00' })).toMatchObject({
      plans: [{ day: '2027-01-02' }],
    });
  });

  it('satu isian yang aneh menggagalkan semuanya', () => {
    const odd: object[] = [
      { ...task, title: '' },
      { ...task, day: '2027-02-30' },
      { ...task, day: 'besok' },
      { ...task, day: '2099-01-01' },
      { ...event, time: null },
      { ...event, time: '8' },
      { ...event, time: '25:00' },
      { ...event, weekly: [8] },
      { ...event, weekly: [], day: null },
      { do: 'delete', title: 'Semua tugas' },
      { do: 'alarm_off' },
      { do: 'out', amount: -5, note: 'x' },
      { do: 'out', amount: '25rb', note: 'x' },
    ];
    for (const item of odd) {
      expect(plansOf(task, item)).toEqual({ type: 'none', reason: 'unclear' });
    }
    expect(plansOf(...Array.from({ length: 6 }, () => task))).toEqual({
      type: 'none',
      reason: 'too_many',
    });
    expect(plansOf()).toBeNull();
  });

  it('tanggal yang sudah lewat tetap tampil supaya bisa dibetulkan', () => {
    expect(plansOf({ ...task, day: '2026-12-30' })).toMatchObject({
      plans: [{ day: '2026-12-30' }],
    });
  });

  it('uang ditolak bila tidak dibuka, kolom yang tidak ada diabaikan', () => {
    const answer = JSON.stringify({ type: 'drafts', items: [{ do: 'out', amount: 1000 }] });
    expect(checkPlansReply(answer, { ...planning, money: false })).toEqual({
      type: 'none',
      reason: 'other',
    });
    for (const column of [0, 3, -1, 1.5]) {
      const reply = plansOf({ ...task, column });
      expect(reply).toMatchObject({ plans: [{ column: column === 1.5 ? 0 : null }] });
    }
  });

  it('pertanyaan dengan pilihan, dan penolakan', () => {
    const ask = (options: unknown) =>
      checkPlansReply(JSON.stringify({ type: 'ask', question: 'Jam berapa?', options }), planning);
    expect(ask(['03.00', '15.00'])).toMatchObject({ options: ['03.00', '15.00'] });
    expect(ask(['03.00'])).toMatchObject({ options: [] });
    expect(ask(['1', '2', '3', '4'])).toMatchObject({ options: [] });
    expect(ask('03.00')).toMatchObject({ options: [] });
    expect(checkPlansReply('{"type":"none","reason":"cannot"}', planning)).toEqual({
      type: 'none',
      reason: 'cannot',
    });
    expect(checkPlansReply('{"type":"none","reason":"x"}', planning)).toMatchObject({
      reason: 'unclear',
    });
    for (const bad of ['', '[]', '{"type":"delete"}', '{"do":"task"}']) {
      expect(checkPlansReply(bad, planning)).toBeNull();
    }
  });

  it('rancangan lama dikirim kembali dalam bentuk yang sama', () => {
    const reply = plansOf(task, { do: 'in', amount: 5000, note: 'Gaji', salary: true });
    if (!reply) throw new Error('harus terbaca');
    const again = checkPlansReply(replyAsHistory(reply, true), planning);
    expect(again).toEqual(reply);
    if (reply.type !== 'drafts' || !reply.money[0]) throw new Error('harus ada uangnya');
    expect(JSON.parse(replyAsHistory(reply.money[0], true))).toMatchObject({
      type: 'drafts',
      items: [{ do: 'in', amount: 5000 }],
    });
  });
});

describe('permintaan tugas, jadwal, dan alarm', () => {
  const said = (asked: AssistantRequest) => {
    const content = deepSeekBody(asked, 'deepseek-flash').messages.at(-1)?.content;
    return typeof content === 'string' ? content : '';
  };
  it('memakai petunjuk sendiri dengan tanggal beserta harinya', () => {
    const body = deepSeekBody(planning, 'deepseek-flash');
    expect(body.messages[0]).toEqual({ role: 'system', content: PLANS_SYSTEM_PROMPT });
    expect(PLANS_SYSTEM_PROMPT).not.toContain(planning.today);
    const content = said(planning);
    expect(content).toContain('Today: Fri 2027-01-01, now 10:00');
    expect(content).toContain('Fri 2027-01-08');
    expect(content).toContain('2. Dikerjakan');
    expect(content).toContain('1. Makan');
    expect(said({ ...planning, money: false })).not.toContain('Makan');
  });

  it('foto tetap dibaca sebagai struk', () => {
    const body = deepSeekBody({ ...planning, photo: PHOTO }, 'deepseek-flash');
    expect(body.messages[0]?.content).toBe(ASSISTANT_SYSTEM_PROMPT);
  });

  it('aplikasi versi lama tetap diterima, hanya untuk uang', () => {
    const { money, plans, columns, clock, ...old } = request;
    expect([money, plans, columns, clock]).toHaveLength(4);
    expect(assistantRequestSchema.parse(old)).toMatchObject({ money: true, plans: false });
  });
});

describe('biaya', () => {
  const usage = { prompt_cache_hit_tokens: 1000, prompt_tokens: 2200, completion_tokens: 100 };
  it('memakai harga cache, dan dua kali lipat di jam sibuk', () => {
    const quiet = new Date('2026-12-29T12:00:00Z');
    const busy = new Date('2026-12-29T07:00:00Z');
    expect(costMicros(usage, quiet)).toBe(243);
    expect(costMicros(usage, busy)).toBe(486);
    expect(isPeakHour(new Date('2026-12-27T07:00:00Z'))).toBe(false);
    expect(isPeakHour(new Date('2026-12-29T04:00:00Z'))).toBe(false);
  });
});

describe('sisa jatah', () => {
  const status: AssistantStatus = {
    enabled: true,
    money: true,
    plans: false,
    budgetReached: false,
    photosPerDay: 5,
    messagesPerDay: 20,
    photosUsed: 0,
    messagesUsed: 0,
  };
  it('memilih alasan yang paling luas akibatnya', () => {
    expect(assistantRest(status)).toBeNull();
    expect(assistantRest({ ...status, photosUsed: 5 })).toBe('photos');
    expect(assistantRest({ ...status, photosUsed: 5, messagesUsed: 20 })).toBe('messages');
    expect(assistantRest({ ...status, budgetReached: true })).toBe('budget');
    expect(assistantRest({ ...status, enabled: false, budgetReached: true })).toBe('off');
    expect(canAsk({ ...status, photosUsed: 7 }, true)).toBe(false);
    expect(canAsk({ ...status, photosUsed: 7 }, false)).toBe(true);
    // Foto hanya untuk struk, jadi tanpa uang jatahnya tidak perlu disebut.
    expect(canAsk({ ...status, money: false }, true)).toBe(false);
    expect(assistantRest({ ...status, money: false, photosUsed: 5 })).toBeNull();
  });
});

describe('lastDayOfMonthNumber', () => {
  it('memilih tanggal yang sudah lewat', () => {
    expect(lastDayOfMonthNumber(5, '2026-12-29')).toBe('2026-12-05');
    expect(lastDayOfMonthNumber(30, '2026-12-29')).toBe('2026-11-30');
    expect(lastDayOfMonthNumber(31, '2026-12-29')).toBeNull();
    expect(lastDayOfMonthNumber(31, '2027-01-02')).toBe('2026-12-31');
  });
});

describe('handleAssistantRequest', () => {
  const answer = (content: string) => ({
    choices: [{ message: { content } }],
    usage: { prompt_tokens: 1000, completion_tokens: 100 },
  });
  function setup(patch: Partial<AssistantDeps> = {}, reserve?: AssistantReserve) {
    const store = {
      consent: vi.fn(() => Promise.resolve({ money: true, plans: true, google: false })),
      access: vi.fn(() => Promise.resolve({ money: true, plans: true })),
      reserve: vi.fn(() =>
        Promise.resolve<AssistantReserve>(reserve ?? { ok: true, day: '2026-12-29' }),
      ),
      settle: vi.fn(() => Promise.resolve()),
    };
    const ask = vi.fn<(body: unknown) => Promise<unknown>>(() =>
      Promise.resolve(answer(JSON.stringify(draft))),
    );
    const log = vi.fn();
    const deps: AssistantDeps = {
      store,
      ask,
      log,
      model: 'deepseek-flash',
      gemini: null,
      now: () => new Date('2026-12-29T12:00:00Z'),
      verifyUser: (token) => Promise.resolve(token === 'ok' ? 'u1' : null),
      ...patch,
    };
    const send = (body: unknown = request, authorization: string | null = 'Bearer ok') =>
      handleAssistantRequest({ method: 'POST', authorization, body }, deps);
    return { store, ask, log, send };
  }

  it('memesan jatah, menjawab, lalu mencatat biaya sebenarnya', async () => {
    const { store, send } = setup();
    const result = await send({ ...request, photo: PHOTO });
    expect(result).toMatchObject({ status: 200, body: { reply: { amount: 87_500 } } });
    expect(store.reserve).toHaveBeenCalledWith('u1', true, RESERVED_MICROS);
    expect(store.settle).toHaveBeenCalledWith({
      userId: 'u1',
      day: '2026-12-29',
      photo: true,
      reservedMicros: RESERVED_MICROS,
      costMicros: 210,
      refund: false,
    });
  });

  it('kemampuan yang dipakai = yang diminta, disetujui, dan dibuka admin', async () => {
    const plans = { type: 'drafts', items: [{ do: 'task', title: 'Baca' }] };
    const today = { ...planning, today: '2026-12-29' };
    const both = setup();
    both.ask.mockResolvedValue(answer(JSON.stringify(plans)));
    expect((await both.send(today)).body.reply).toMatchObject({ plans: [{ title: 'Baca' }] });

    // Tidak setuju atau belum dibuka: tetap untuk uang, dan nama kolomnya tidak ikut terkirim.
    for (const gate of ['consent', 'access'] as const) {
      const narrow = setup();
      narrow.store[gate].mockResolvedValue({ money: true, plans: false, google: false });
      expect((await narrow.send(today)).body.reply).toMatchObject({ type: 'draft' });
      expect(JSON.stringify(narrow.ask.mock.calls)).not.toContain('Dikerjakan');
    }
    const off = setup();
    off.store.access.mockResolvedValue({ money: false, plans: false });
    expect(await off.send(today)).toEqual({ status: 429, body: { error: 'off' } });
    expect(off.ask).not.toHaveBeenCalled();

    const only = setup();
    only.store.access.mockResolvedValue({ money: false, plans: true });
    only.ask.mockResolvedValue(answer(JSON.stringify(plans)));
    expect((await only.send(today)).status).toBe(200);
    expect(JSON.stringify(only.ask.mock.calls)).not.toContain('Transport');
    expect((await only.send({ ...today, photo: PHOTO })).body).toEqual({ error: 'off' });
  });

  describe('Gemini dulu, lalu DeepSeek', () => {
    const withGemini = (free = true) => {
      const gemini = {
        ask: vi.fn<(body: unknown) => Promise<unknown>>(() =>
          Promise.resolve(answer('```json\n' + JSON.stringify(draft) + '\n```')),
        ),
        model: 'gemini-3.5-flash-lite',
        free,
      };
      const all = setup({ gemini });
      all.store.consent.mockResolvedValue({ money: true, plans: true, google: true });
      return { ...all, gemini };
    };

    it('yang menjawab Gemini, DeepSeek tidak ikut dikirimi', async () => {
      const { store, send, ask, gemini } = withGemini();
      expect((await send()).status).toBe(200);
      expect(gemini.ask).toHaveBeenCalledWith(
        expect.objectContaining({ model: 'gemini-3.5-flash-lite', reasoning_effort: 'minimal' }),
      );
      expect(gemini.ask.mock.calls[0]?.[0]).not.toHaveProperty('thinking');
      expect(ask).not.toHaveBeenCalled();
      expect(store.settle).toHaveBeenCalledWith(expect.objectContaining({ costMicros: 0 }));

      const paid = withGemini(false);
      await paid.send();
      // 1000 token masuk dan 100 keluar.
      expect(paid.store.settle).toHaveBeenCalledWith(expect.objectContaining({ costMicros: 550 }));
    });

    it('jatahnya habis atau gagal: DeepSeek menjawab, jatah pengguna tetap satu', async () => {
      for (const reason of ['http_429', 'http_401', 'http_503', 'timeout']) {
        const { store, send, ask, gemini, log } = withGemini();
        gemini.ask.mockRejectedValue(new Error(reason));
        expect((await send()).status).toBe(200);
        expect(ask).toHaveBeenCalledTimes(1);
        expect(store.reserve).toHaveBeenCalledTimes(1);
        expect(store.settle).toHaveBeenCalledWith(expect.objectContaining({ costMicros: 210 }));
        expect(log).toHaveBeenCalledWith(expect.stringContaining(reason));
      }
    });

    it('yang belum setuju dikirim ke Google hanya memakai DeepSeek', async () => {
      const { store, send, ask, gemini } = withGemini();
      store.consent.mockResolvedValue({ money: true, plans: true, google: false });
      expect((await send()).status).toBe(200);
      expect(gemini.ask).not.toHaveBeenCalled();
      expect(ask).toHaveBeenCalledTimes(1);
    });
  });

  it('tidak bertanya ke AI tanpa masuk, persetujuan, jatah, atau kunci', async () => {
    const guest = setup();
    expect((await guest.send(request, null)).status).toBe(401);
    expect((await guest.send(request, 'Bearer salah')).status).toBe(401);
    expect((await guest.send({ text: 'x' })).status).toBe(400);
    expect((await guest.send({ ...request, today: '2027-02-01' })).body.error).toBe('wrong_clock');
    guest.store.consent.mockResolvedValue({ money: false, plans: false, google: false });
    expect((await guest.send()).body).toEqual({ error: 'no_consent' });
    expect(guest.ask).not.toHaveBeenCalled();
    expect(guest.store.reserve).not.toHaveBeenCalled();

    const empty = setup({}, { ok: false, reason: 'photos' });
    expect(await empty.send()).toEqual({ status: 429, body: { error: 'photos' } });
    expect(empty.ask).not.toHaveBeenCalled();
    expect((await setup({ ask: null }).send()).status).toBe(503);
  });

  it('jawaban gagal atau rusak mengembalikan jatah, dan isinya tidak masuk log', async () => {
    const down = setup();
    down.ask.mockRejectedValue(new Error('http_503'));
    expect((await down.send()).status).toBe(502);
    expect(down.store.settle).toHaveBeenCalledWith(
      expect.objectContaining({ refund: true, costMicros: 0 }),
    );

    // Kunci ditolak atau saldo habis: mencoba lagi percuma, jadi alasannya disebut.
    for (const [status, error] of [
      ['http_401', 'ai_key'],
      ['http_402', 'ai_balance'],
    ]) {
      const refused = setup();
      refused.ask.mockRejectedValue(new Error(status));
      expect(await refused.send()).toEqual({ status: 503, body: { error } });
      expect(refused.store.settle).toHaveBeenCalledWith(expect.objectContaining({ refund: true }));
    }

    const blank = setup();
    blank.ask.mockResolvedValue(answer('rahasia'));
    expect((await blank.send()).status).toBe(502);
    // Tetap ditagih DeepSeek, jadi biayanya tetap dihitung.
    expect(blank.store.settle).toHaveBeenCalledWith(
      expect.objectContaining({ refund: true, costMicros: 210 }),
    );
    expect(JSON.stringify(blank.log.mock.calls)).not.toContain('rahasia');
  });
});
