/**
 * Alur Edge Function `assistant` tanpa Supabase/Deno (polanya sama dengan `coach/job.ts`): masuk →
 * persetujuan → jatah → AI → periksa jawaban → catat biayanya. Isi pesan dan foto tidak pernah
 * masuk ke penyimpanan maupun log.
 */
import { z } from 'zod';
import { addDays, toLocalDay } from '../time';
import { costMicros, geminiCostMicros, RESERVED_MICROS, tokenUsageSchema } from './cost';
import {
  deepSeekBody,
  deepSeekReplySchema,
  geminiBody,
  usesPlans,
  type DeepSeekBody,
  type GeminiBody,
} from './prompt';
import { assistantRequestSchema, checkPlansReply, checkReply } from './request';

/** Hasil memesan jatah (fungsi SQL `assistant_reserve`). */
export const assistantReserveSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true), day: z.string() }),
  z.object({ ok: z.literal(false), reason: z.enum(['off', 'budget', 'photos', 'messages']) }),
]);
export type AssistantReserve = z.infer<typeof assistantReserveSchema>;

/** Dua kemampuan yang disetujui dan dibuka sendiri-sendiri. */
export interface AssistantAbilities {
  money: boolean;
  plans: boolean;
}

export interface AssistantStore {
  /** Yang disetujui pengguna di layar penjelasannya. */
  consent(userId: string): Promise<
    AssistantAbilities & {
      /** Setuju juga dikirim ke Google. Yang setuju sebelum ada Gemini hanya memakai DeepSeek. */
      google: boolean;
    }
  >;
  /** Yang dibuka admin untuk pengguna ini. */
  access(userId: string): Promise<AssistantAbilities>;
  reserve(userId: string, photo: boolean, reservedMicros: number): Promise<AssistantReserve>;
  settle(result: {
    userId: string;
    day: string;
    photo: boolean;
    reservedMicros: number;
    costMicros: number;
    /** Tidak ada jawaban yang bisa dipakai: jatahnya dikembalikan. */
    refund: boolean;
  }): Promise<void>;
}

/** AI yang ditanya lebih dulu; kalau jatahnya habis atau gagal, DeepSeek yang menjawab. */
export interface FirstAi {
  ask(body: GeminiBody): Promise<unknown>;
  model: string;
  /** Tingkat gratis: tidak dihitung ke batas biaya bulanan. */
  free: boolean;
}

export interface AssistantDeps {
  store: AssistantStore;
  now: () => Date;
  /** `null` = `DEEPSEEK_API_KEY` belum dipasang. */
  ask: ((body: DeepSeekBody) => Promise<unknown>) | null;
  model: string;
  /** `null` = `GEMINI_API_KEY` belum dipasang. */
  gemini: FirstAi | null;
  verifyUser(token: string): Promise<string | null>;
  log?: (message: string) => void;
}

export interface AssistantHttpRequest {
  method: string;
  authorization: string | null;
  body: unknown;
}

export interface AssistantHttpResponse {
  status: number;
  body: Record<string, unknown>;
}

const fail = (status: number, error: string): AssistantHttpResponse => ({
  status,
  body: { error },
});

/** Penolakan DeepSeek yang hanya bisa diselesaikan pemilik aplikasi, bukan dengan mencoba lagi. */
const REFUSED: Readonly<Record<string, string>> = {
  http_401: 'ai_key',
  http_403: 'ai_key',
  http_402: 'ai_balance',
};

export async function handleAssistantRequest(
  http: AssistantHttpRequest,
  deps: AssistantDeps,
): Promise<AssistantHttpResponse> {
  if (http.method !== 'POST') return fail(405, 'method_not_allowed');
  const token = /^Bearer\s+(.+)$/i.exec(http.authorization ?? '')?.[1];
  const userId = token ? await deps.verifyUser(token) : null;
  if (!userId) return fail(401, 'unauthorized');

  const parsed = assistantRequestSchema.safeParse(http.body);
  if (!parsed.success) return fail(400, 'invalid_request');
  const asked = parsed.data;
  // Tanggal dari perangkat boleh beda satu hari karena zona waktu, selebihnya jamnya salah.
  const utcDay = toLocalDay(deps.now(), 'UTC');
  if (asked.today < addDays(utcDay, -1) || asked.today > addDays(utcDay, 1)) {
    return fail(400, 'wrong_clock');
  }

  const [consent, access] = await Promise.all([
    deps.store.consent(userId),
    deps.store.access(userId),
  ]);
  const photo = asked.photo !== null;
  // Yang diminta aplikasi, yang disetujui pengguna, dan yang dibuka admin harus sama-sama ada.
  const agreed = {
    money: asked.money && consent.money,
    plans: asked.plans && consent.plans && !photo,
  };
  if (!agreed.money && !agreed.plans) return fail(403, 'no_consent');
  const can = { money: agreed.money && access.money, plans: agreed.plans && access.plans };
  if (!can.money && !can.plans) return fail(429, 'off');
  const request = {
    ...asked,
    ...can,
    // Nama yang tidak perlu untuk kemampuan yang dipakai tidak ikut dikirim ke AI.
    pockets: can.money ? asked.pockets : [],
    columns: can.plans ? asked.columns : [],
  };
  const gemini = consent.google ? deps.gemini : null;
  if (!deps.ask && !gemini) return fail(503, 'not_configured');

  const reserved = await deps.store.reserve(userId, photo, RESERVED_MICROS);
  if (!reserved.ok) return fail(429, reserved.reason);

  const askInOrder = async (): Promise<{ byGemini: boolean; raw: unknown }> => {
    if (gemini) {
      try {
        return { byGemini: true, raw: await gemini.ask(geminiBody(request, gemini.model)) };
      } catch (error) {
        // Jatah habis (429), kunci salah, atau tidak menjawab: pengguna tidak perlu tahu bedanya.
        if (!deps.ask) throw error;
        const reason = error instanceof Error ? error.message : 'tidak dikenal';
        deps.log?.(`assistant: pindah dari Gemini ke DeepSeek (${reason})`);
      }
    }
    if (!deps.ask) throw new Error('not_configured');
    return { byGemini: false, raw: await deps.ask(deepSeekBody(request, deps.model)) };
  };

  let cost = 0;
  let refused: string | undefined;
  let reply: ReturnType<typeof checkReply> = null;
  try {
    const { byGemini, raw } = await askInOrder();
    const answer = deepSeekReplySchema.parse(raw);
    const usage = tokenUsageSchema.safeParse(answer.usage);
    // Tanpa angka pemakaian biayanya dianggap sebesar yang dipesan, bukan gratis.
    if (byGemini && gemini?.free) cost = 0;
    else if (!usage.success) cost = RESERVED_MICROS;
    else cost = byGemini ? geminiCostMicros(usage.data) : costMicros(usage.data, deps.now());
    const content = answer.choices[0]?.message.content ?? '';
    reply = usesPlans(request) ? checkPlansReply(content, request) : checkReply(content, request);
    if (!reply) deps.log?.('assistant: jawaban AI tidak bisa dipakai');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'tidak dikenal';
    refused = REFUSED[message];
    deps.log?.(`assistant: AI gagal (${message})`);
  }
  await deps.store.settle({
    userId,
    day: reserved.day,
    photo,
    reservedMicros: RESERVED_MICROS,
    costMicros: cost,
    refund: reply === null,
  });
  if (refused) return fail(503, refused);
  return reply ? { status: 200, body: { reply } } : fail(502, 'ai_failed');
}
