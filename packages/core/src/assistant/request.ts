import { z } from 'zod';
import { addDays, parseClock } from '../time';
import { isRealDay, MAX_DRAFT_AMOUNT, MAX_DRAFT_NOTE, isDraftDay } from './draft';
import {
  firstWeekly,
  MAX_PLAN_TITLE,
  MAX_PLANS,
  planItemSchema,
  planProblem,
  tidyPlan,
  type LocalNow,
  type PlanItem,
} from './plan';

export const MAX_MESSAGE = 500;
/** Yang diingat AI hanya beberapa pesan terakhir, bukan seluruh obrolan. */
export const HISTORY_SIZE = 4;
/** Lima rancangan dalam bentuk yang dibaca AI. */
const MAX_HISTORY = 1500;
export const MAX_POCKETS = 60;
export const MAX_COLUMNS = 20;
const MAX_OPTIONS = 3;
const MAX_OPTION = 40;
/** Foto sudah dikecilkan di perangkat (sekitar 300 KB); ini batas amannya dalam huruf base64. */
export const MAX_PHOTO_CHARS = 2_000_000;

/** Yang dikirim aplikasi ke Edge Function `assistant`. */
export const assistantRequestSchema = z
  .object({
    text: z.string().trim().max(MAX_MESSAGE),
    // Hanya isi fotonya, tidak pernah alamat: server tidak boleh disuruh membuka alamat lain.
    photo: z
      .string()
      .max(MAX_PHOTO_CHARS)
      .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/)
      .nullable(),
    history: z
      .array(
        z.object({ role: z.enum(['user', 'assistant']), text: z.string().min(1).max(MAX_HISTORY) }),
      )
      .max(HISTORY_SIZE),
    /** Nama pos saja, tanpa jumlahnya. */
    pockets: z.array(z.string().trim().min(1).max(60)).max(MAX_POCKETS),
    today: z.string().refine(isRealDay),
    locale: z.enum(['id', 'en']),
    /**
     * Yang disetujui pengguna. Aplikasi versi lama tidak mengirim keduanya: hanya untuk uang, dan
     * jawabannya tetap dalam bentuk lama.
     */
    money: z.boolean().default(true),
    plans: z.boolean().default(false),
    /** Nama kolom di papan pribadi; tugasnya sendiri tidak dikirim. */
    columns: z.array(z.string().trim().min(1).max(60)).max(MAX_COLUMNS).default([]),
    /** Jam dinding pengguna, untuk "nanti jam 5". */
    clock: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .default('00:00'),
  })
  .refine((r) => r.text !== '' || r.photo !== null);
export type AssistantRequest = z.infer<typeof assistantRequestSchema>;

const moneyReplySchema = z.object({
  type: z.literal('draft'),
  kind: z.enum(['out', 'in']),
  amount: z.number().int().positive().max(MAX_DRAFT_AMOUNT),
  note: z.string().max(MAX_DRAFT_NOTE),
  pocket: z.number().int().nonnegative().nullable(),
  day: z.string().refine(isRealDay),
  salary: z.boolean(),
});
export type MoneyReply = z.infer<typeof moneyReplySchema>;

export const NONE_REASONS = [
  'unreadable',
  'not_money',
  /** Isiannya aneh, atau pesannya tidak bisa dimengerti. */
  'unclear',
  /** Menghapus, mengubah, atau melonggarkan sesuatu. */
  'cannot',
  /** Bukan tugas, jadwal, alarm, atau uang. */
  'other',
  'too_many',
] as const;

/** Jawaban yang sudah diperiksa. `pocket` = urutan di `pockets` permintaan, mulai dari 0. */
export const assistantReplySchema = z.discriminatedUnion('type', [
  moneyReplySchema,
  /** Beberapa hal sekaligus; hanya untuk permintaan dengan `plans`. */
  z.object({
    type: z.literal('drafts'),
    plans: z.array(planItemSchema).max(MAX_PLANS),
    money: z.array(moneyReplySchema).max(MAX_PLANS),
  }),
  z.object({
    type: z.literal('ask'),
    question: z.string().min(1).max(200),
    /** Yang sudah terbaca dari fotonya: jawaban pengguna dikirim tanpa foto itu lagi. */
    note: z.string().max(60),
    day: z.string().refine(isRealDay).nullable(),
    /** Jawaban yang bisa diketuk. */
    options: z.array(z.string().min(1).max(MAX_OPTION)).max(MAX_OPTIONS).default([]),
  }),
  z.object({ type: z.literal('none'), reason: z.enum(NONE_REASONS) }),
]);
export type AssistantReply = z.infer<typeof assistantReplySchema>;

/** Balasan Edge Function `assistant` yang dibaca aplikasi. */
export const assistantFunctionReplySchema = z.object({ reply: assistantReplySchema });
export const assistantFunctionErrorSchema = z.object({ error: z.string() });

const rawDraft = z.object({
  type: z.literal('draft'),
  kind: z.enum(['out', 'in']),
  amount: z.number(),
  note: z.string().catch(''),
  pocket: z.number().int().nullable().catch(null),
  date: z.string().catch(''),
  salary: z.boolean().catch(false),
});
const rawOther = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('ask'),
    question: z.string().trim().min(1),
    note: z.string().catch(''),
    date: z.string().catch(''),
    options: z.array(z.string()).catch([]),
  }),
  z.object({
    type: z.literal('none'),
    reason: z.enum(['unreadable', 'not_money']).catch('not_money'),
  }),
]);

/** Satu baris, tanpa karakter kendali, dan tanpa deretan angka panjang seperti nomor kartu. */
const clean = (text: string, max: number) =>
  text
    .replace(/[\p{Cc}\p{Cf}]+/gu, ' ')
    .replace(/(?:\d[ -]?){10,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
    .trim();

/** Satu pilihan saja bukan pilihan; yang seperti itu dijawab dengan mengetik. */
function optionsOf(options: readonly string[]): string[] {
  const list = [...new Set(options.map((o) => clean(o, MAX_OPTION)))].filter(Boolean);
  return list.length > 1 && list.length <= MAX_OPTIONS ? list : [];
}

function parseJson(content: string): unknown {
  try {
    // Gemini kadang membungkus jawabannya dengan pagar kode.
    return JSON.parse(content.trim().replace(/^```(?:json)?\s*|\s*```$/g, ''));
  } catch {
    return null;
  }
}

/**
 * Periksa jawaban AI sebelum sampai ke layar. Jumlah yang tidak masuk akal ditolak seluruhnya;
 * tanggal dan pos yang tidak masuk akal diganti hari ini dan "belum dipilih", karena keduanya
 * terlihat dan bisa dibetulkan di layar. `null` = bukan jawaban yang bisa dipakai.
 */
export function checkReply(
  content: string,
  request: Pick<AssistantRequest, 'pockets' | 'today' | 'photo'>,
): AssistantReply | null {
  return checkMoney(parseJson(content), request);
}

function checkMoney(
  raw: unknown,
  request: Pick<AssistantRequest, 'pockets' | 'today' | 'photo'>,
): AssistantReply | null {
  const other = rawOther.safeParse(raw);
  if (other.success) {
    if (other.data.type === 'none') return other.data;
    const { question, note, date, options } = other.data;
    const day = isDraftDay(date, request.today) ? date : null;
    return {
      type: 'ask',
      question: clean(question, 200) || '?',
      note: clean(note, 60),
      day,
      options: optionsOf(options),
    };
  }
  const parsed = rawDraft.safeParse(raw);
  if (!parsed.success) return null;
  const { kind, amount, note, pocket, date, salary } = parsed.data;
  if (!Number.isInteger(amount) || amount < 1 || amount > MAX_DRAFT_AMOUNT) {
    return { type: 'none', reason: request.photo === null ? 'not_money' : 'unreadable' };
  }
  const known = pocket !== null && pocket >= 1 && pocket <= request.pockets.length;
  return {
    type: 'draft',
    kind,
    amount,
    note: clean(note, MAX_DRAFT_NOTE),
    pocket: kind === 'out' && known ? pocket - 1 : null,
    day: isDraftDay(date, request.today) ? date : request.today,
    salary: kind === 'in' && salary,
  };
}

const optionalText = z.string().trim().nullish();
const rawPlan = z.object({
  do: z.enum(['task', 'event', 'alarm']),
  title: optionalText,
  day: optionalText,
  weekly: z.array(z.number()).nullish(),
  time: optionalText,
  end: optionalText,
  column: z.number().nullish(),
});
const rawPlans = z.discriminatedUnion('type', [
  z.object({ type: z.literal('drafts'), items: z.array(z.unknown()).min(1) }),
  z.object({
    type: z.literal('ask'),
    question: z.string().trim().min(1),
    options: z.array(z.string()).catch([]),
  }),
  z.object({
    type: z.literal('none'),
    reason: z.enum(['cannot', 'other', 'too_many', 'unclear']).catch('unclear'),
  }),
]);

/** `null` = isiannya tidak masuk akal. Tidak ada yang ditebak: jam atau tanggal yang salah berbahaya. */
function checkPlan(raw: unknown, now: LocalNow, columns: number): PlanItem | null {
  const parsed = rawPlan.safeParse(raw);
  if (!parsed.success) return null;
  const { do: kind, title, day, weekly, time, end, column } = parsed.data;
  const days = [...new Set(weekly ?? [])].sort((a, b) => a - b);
  const known = typeof column === 'number' && column >= 1 && column <= columns;
  const item = planItemSchema.safeParse({
    ...tidyPlan({
      kind,
      title: clean(title ?? '', MAX_PLAN_TITLE),
      day: day || null,
      weekly: days,
      time: time || null,
      end: end || null,
    }),
    column: kind === 'task' && known ? Math.trunc(column) - 1 : null,
  });
  if (!item.success) return null;
  const { data } = item;
  if (data.weekly.length > 0) {
    // Harinya dihitung di sini, bukan oleh AI: dari tanggal mulainya, atau dari sekarang.
    const passed = data.time !== null && parseClock(data.time) <= now.minutes;
    const soonest = passed ? addDays(now.today, 1) : now.today;
    const from = data.day !== null && data.day > soonest ? data.day : soonest;
    data.day = firstWeekly(data.weekly, from);
  }
  if (kind === 'alarm' && data.day === null && data.time !== null) {
    // Alarm tanpa hari berbunyi di jam itu berikutnya, seperti jam alarm biasa.
    data.day = parseClock(data.time) > now.minutes ? now.today : addDays(now.today, 1);
  }
  const problem = planProblem(data, now);
  // Tanggal yang sudah lewat tetap ditampilkan: di layar terlihat merah dan bisa dibetulkan.
  return problem === null || problem === 'past' ? data : null;
}

/**
 * Periksa jawaban AI yang boleh berisi beberapa hal. Satu isian yang aneh menggagalkan semuanya:
 * membuang satu saja diam-diam membuat pengguna mengira semuanya sudah dicatat.
 */
export function checkPlansReply(
  content: string,
  request: Pick<
    AssistantRequest,
    'pockets' | 'today' | 'photo' | 'clock' | 'columns' | 'money' | 'text'
  >,
): AssistantReply | null {
  const parsed = rawPlans.safeParse(parseJson(content));
  if (!parsed.success) return null;
  const { data } = parsed;
  if (data.type === 'none') return data;
  if (data.type === 'ask') {
    const question = clean(data.question, 200) || '?';
    return { type: 'ask', question, note: '', day: null, options: optionsOf(data.options) };
  }
  if (data.items.length > MAX_PLANS) return { type: 'none', reason: 'too_many' };
  const now = { today: request.today, minutes: parseClock(request.clock) };
  const plans: PlanItem[] = [];
  const money: MoneyReply[] = [];
  for (const raw of data.items) {
    const kind = z.object({ do: z.enum(['out', 'in']) }).safeParse(raw).data?.do;
    if (kind) {
      if (!request.money) return { type: 'none', reason: 'other' };
      const draft = checkMoney({ ...(raw as object), type: 'draft', kind }, request);
      if (draft?.type !== 'draft') return { type: 'none', reason: 'unclear' };
      money.push(draft);
      continue;
    }
    const plan = checkPlan(raw, now, request.columns.length);
    if (!plan) return { type: 'none', reason: 'unclear' };
    plans.push(plan);
  }
  return { type: 'drafts', plans, money };
}

const shortMoney = ({ note, pocket, day, ...rest }: MoneyReply) => ({
  ...rest,
  note: note.slice(0, 60),
  pocket: pocket === null ? null : pocket + 1,
  date: day,
});

/** Jawaban lama dalam bentuk yang dibaca AI, untuk `history`. `plans` = memakai bentuk yang baru. */
export function replyAsHistory(reply: AssistantReply, plans = false): string {
  switch (reply.type) {
    case 'none':
      return JSON.stringify(reply);
    case 'ask': {
      const { type, question, note, day } = reply;
      return JSON.stringify(plans ? { type, question } : { type, question, note, date: day });
    }
    case 'draft': {
      if (!plans) return JSON.stringify(shortMoney(reply));
      return replyAsHistory({ type: 'drafts', plans: [], money: [reply] });
    }
    case 'drafts': {
      const items = [
        ...reply.plans.map(({ kind, column, title, ...rest }) => ({
          do: kind,
          title: title.slice(0, 60),
          ...rest,
          column: column === null ? null : column + 1,
        })),
        ...reply.money.map((draft) => {
          const { kind, amount, note, pocket, date, salary } = shortMoney(draft);
          return { do: kind, amount, note, pocket, date, salary };
        }),
      ];
      return JSON.stringify({ type: 'drafts', items });
    }
  }
}
