import { z } from 'zod';
import { isRealDay, MAX_DRAFT_AMOUNT, MAX_DRAFT_NOTE, isDraftDay } from './draft';

export const MAX_MESSAGE = 500;
/** Yang diingat AI hanya beberapa pesan terakhir, bukan seluruh obrolan. */
export const HISTORY_SIZE = 4;
export const MAX_POCKETS = 60;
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
        z.object({ role: z.enum(['user', 'assistant']), text: z.string().min(1).max(MAX_MESSAGE) }),
      )
      .max(HISTORY_SIZE),
    /** Nama pos saja, tanpa jumlahnya. */
    pockets: z.array(z.string().trim().min(1).max(60)).max(MAX_POCKETS),
    today: z.string().refine(isRealDay),
    locale: z.enum(['id', 'en']),
  })
  .refine((r) => r.text !== '' || r.photo !== null);
export type AssistantRequest = z.infer<typeof assistantRequestSchema>;

/** Jawaban yang sudah diperiksa. `pocket` = urutan di `pockets` permintaan, mulai dari 0. */
export const assistantReplySchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('draft'),
    kind: z.enum(['out', 'in']),
    amount: z.number().int().positive().max(MAX_DRAFT_AMOUNT),
    note: z.string().max(MAX_DRAFT_NOTE),
    pocket: z.number().int().nonnegative().nullable(),
    day: z.string().refine(isRealDay),
    salary: z.boolean(),
  }),
  z.object({
    type: z.literal('ask'),
    question: z.string().min(1).max(200),
    /** Yang sudah terbaca dari fotonya: jawaban pengguna dikirim tanpa foto itu lagi. */
    note: z.string().max(60),
    day: z.string().refine(isRealDay).nullable(),
  }),
  z.object({ type: z.literal('none'), reason: z.enum(['unreadable', 'not_money']) }),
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

function parseJson(content: string): unknown {
  try {
    return JSON.parse(content);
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
  const raw = parseJson(content);
  const other = rawOther.safeParse(raw);
  if (other.success) {
    if (other.data.type === 'none') return other.data;
    const { question, note, date } = other.data;
    const day = isDraftDay(date, request.today) ? date : null;
    return { type: 'ask', question: clean(question, 200) || '?', note: clean(note, 60), day };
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

/** Jawaban lama dalam bentuk yang dibaca AI, untuk `history`. */
export function replyAsHistory(reply: AssistantReply): string {
  if (reply.type === 'none') return JSON.stringify(reply);
  const { day, ...rest } = reply;
  if (rest.type === 'ask') return JSON.stringify({ ...rest, date: day });
  const { note, pocket } = rest;
  return JSON.stringify({
    ...rest,
    note: note.slice(0, 60),
    pocket: pocket === null ? null : pocket + 1,
    date: day,
  });
}
