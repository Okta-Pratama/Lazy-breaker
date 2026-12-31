/**
 * Edge Function `assistant` (docs/blueprint/13-asisten.md): adaptor tipis Deno. Semua keputusan ada
 * di bundle core (`../_shared/assistant-core.js`, dites Vitest); file ini hanya menyambungkan
 * Supabase (service role, hanya di server), Gemini, dan DeepSeek.
 *
 * Dipanggil aplikasi dengan `Authorization: Bearer <JWT pengguna>`. Foto dan pesannya diteruskan ke
 * AI lalu dilupakan: tidak ditulis ke database, Storage, maupun log.
 *
 * Secrets (Supabase → Edge Functions → Secrets, tidak pernah di frontend/repo):
 * - `GEMINI_API_KEY` (opsional, dari Google AI Studio): ditanya lebih dulu, hanya untuk pengguna yang
 *   setuju dikirim ke Google. Kalau jatahnya habis atau gagal, DeepSeek yang menjawab.
 * - `GEMINI_FREE` (opsional): isi `true` bila kuncinya tingkat gratis, supaya tidak dihitung ke batas
 *   biaya bulanan. Tanpa ini dianggap berbayar.
 * - `GEMINI_MODEL` (opsional, bawaan `gemini-3.5-flash-lite`).
 * - `DEEPSEEK_API_KEY`: tanpa ini dan tanpa Gemini, Asisten menjawab "belum siap".
 * - `DEEPSEEK_MODEL` (opsional, bawaan `deepseek-flash`). Harganya ada di core `assistant/cost.ts`.
 * - `DEEPSEEK_BASE_URL` (opsional, bawaan https://api.deepseek.com). Kunci hanya berlaku di alamat
 *   penerbitnya: untuk AriaRouter isi https://router.ariaseta.com/v1.
 */
import { createClient } from 'npm:@supabase/supabase-js@^2';
import { assistantReserveSchema, handleAssistantRequest } from '../_shared/assistant-core.js';

const TIMEOUT_MS = 45_000;
/** Lebih singkat, supaya masih ada waktu bertanya ke DeepSeek. */
const GEMINI_TIMEOUT_MS = 20_000;
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/openai';
/** Sedikit di atas batas foto di core, supaya badan yang kebesaran ditolak sebelum dibaca. */
const MAX_BODY_BYTES = 2_100_000;

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  { auth: { persistSession: false, autoRefreshToken: false } },
);

// Spasi atau baris kosong mudah ikut tersalin saat kuncinya ditempel.
const apiKey = (Deno.env.get('DEEPSEEK_API_KEY') ?? '').trim();
const model = Deno.env.get('DEEPSEEK_MODEL') || 'deepseek-flash';
const baseUrl = (Deno.env.get('DEEPSEEK_BASE_URL') || 'https://api.deepseek.com').replace(
  /\/+$/,
  '',
);

const geminiKey = (Deno.env.get('GEMINI_API_KEY') ?? '').trim();

async function chat(url: string, key: string, timeout: number, body: unknown): Promise<unknown> {
  const response = await fetch(`${url}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  });
  // Hanya statusnya: isi balasan galat bisa memuat potongan pesan pengguna.
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(`http_${response.status}`);
  }
  return await response.json();
}

function must<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

const store = {
  async consent(userId: string) {
    const row = must(
      await supabase.from('user_settings').select('assistant').eq('user_id', userId).maybeSingle(),
    );
    const money = row?.assistant?.enabled === true;
    return {
      money,
      plans: money && row?.assistant?.plans === true,
      google: money && row?.assistant?.google === true,
    };
  },
  async access(userId: string) {
    const row = must(await supabase.rpc('assistant_access', { p_user: userId }));
    return { money: row?.money === true, plans: row?.plans === true };
  },
  async reserve(userId: string, photo: boolean, reservedMicros: number) {
    return assistantReserveSchema.parse(
      must(
        await supabase.rpc('assistant_reserve', {
          p_user: userId,
          p_photo: photo,
          p_reserved: reservedMicros,
        }),
      ),
    );
  },
  async settle(result: {
    userId: string;
    day: string;
    photo: boolean;
    reservedMicros: number;
    costMicros: number;
    refund: boolean;
  }) {
    must(
      await supabase.rpc('assistant_settle', {
        p_user: result.userId,
        p_day: result.day,
        p_photo: result.photo,
        p_reserved: result.reservedMicros,
        p_cost: result.costMicros,
        p_refund: result.refund,
      }),
    );
  },
};

async function verifyUser(token: string): Promise<string | null> {
  const { data, error } = await supabase.auth.getUser(token);
  return error ? null : (data.user?.id ?? null);
}

/** Badan yang bukan JSON atau kebesaran jadi `null`, lalu ditolak pemeriksaan di core. */
async function readBody(req: Request): Promise<unknown> {
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return null;
  try {
    const text = await req.text();
    return text.length > MAX_BODY_BYTES ? null : JSON.parse(text);
  } catch {
    return null;
  }
}

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const result = await handleAssistantRequest(
      {
        method: req.method,
        authorization: req.headers.get('authorization'),
        body: req.method === 'POST' ? await readBody(req) : null,
      },
      {
        store,
        now: () => new Date(),
        ask: apiKey ? (body: unknown) => chat(baseUrl, apiKey, TIMEOUT_MS, body) : null,
        model,
        gemini: geminiKey
          ? {
              ask: (body: unknown) => chat(GEMINI_URL, geminiKey, GEMINI_TIMEOUT_MS, body),
              model: Deno.env.get('GEMINI_MODEL') || 'gemini-3.5-flash-lite',
              free: Deno.env.get('GEMINI_FREE')?.trim().toLowerCase() === 'true',
            }
          : null,
        verifyUser,
        log: (message: string) => console.log(message),
      },
    );
    return Response.json(result.body, { status: result.status, headers: cors });
  } catch (error) {
    console.error('assistant gagal', error instanceof Error ? error.message : 'tidak dikenal');
    return Response.json({ error: 'internal' }, { status: 500, headers: cors });
  }
});
