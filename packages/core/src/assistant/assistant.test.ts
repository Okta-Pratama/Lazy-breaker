import { describe, expect, it, vi } from 'vitest';
import { costMicros, isPeakHour, RESERVED_MICROS } from './cost';
import { lastDayOfMonthNumber } from './draft';
import { handleAssistantRequest, type AssistantDeps, type AssistantReserve } from './handler';
import { assistantRest, canAsk, type AssistantStatus } from './limits';
import { ASSISTANT_SYSTEM_PROMPT, deepSeekBody } from './prompt';
import {
  assistantRequestSchema,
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
      hasConsent: vi.fn(() => Promise.resolve(true)),
      reserve: vi.fn(() =>
        Promise.resolve<AssistantReserve>(reserve ?? { ok: true, day: '2026-12-29' }),
      ),
      settle: vi.fn(() => Promise.resolve()),
    };
    const ask = vi.fn(() => Promise.resolve<unknown>(answer(JSON.stringify(draft))));
    const log = vi.fn();
    const deps: AssistantDeps = {
      store,
      ask,
      log,
      model: 'deepseek-flash',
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

  it('tidak bertanya ke AI tanpa masuk, persetujuan, jatah, atau kunci', async () => {
    const guest = setup();
    expect((await guest.send(request, null)).status).toBe(401);
    expect((await guest.send(request, 'Bearer salah')).status).toBe(401);
    expect((await guest.send({ text: 'x' })).status).toBe(400);
    expect((await guest.send({ ...request, today: '2027-02-01' })).body.error).toBe('wrong_clock');
    guest.store.hasConsent.mockResolvedValue(false);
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
