/**
 * Edge Function `coach-weekly` (04 §7): adaptor tipis Deno. Semua keputusan ada di bundle core
 * (`../_shared/coach-core.js`, dites Vitest); file ini hanya menyambungkan Supabase (service role,
 * hanya di server) dan Claude API.
 *
 * Pemicu:
 * - Tombol "Buat laporan minggu ini": `Authorization: Bearer <JWT pengguna>`.
 * - pg_cron per jam (migration coach_cron): header `x-cron-secret`.
 *
 * Secrets (Supabase → Edge Functions → Secrets, tidak pernah di frontend/repo):
 * - `ANTHROPIC_API_KEY`: tanpa ini laporan tetap dibuat memakai template.
 * - `AI_MODEL`: mis. `claude-haiku-5-5`.
 * - `COACH_CRON_SECRET`: sama dengan rahasia `coach_cron_secret` di Vault.
 * `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` disediakan otomatis oleh Supabase.
 */
import Anthropic from 'npm:@anthropic-ai/sdk@^0';
import { createClient } from 'npm:@supabase/supabase-js@^2';
import { handleCoachRequest } from '../_shared/coach-core.js';

const DEFAULT_MODEL = 'claude-haiku-5-5';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  { auth: { persistSession: false, autoRefreshToken: false } },
);

const apiKey = Deno.env.get('ANTHROPIC_API_KEY') ?? '';
const model = Deno.env.get('AI_MODEL') || DEFAULT_MODEL;
const anthropic = apiKey ? new Anthropic({ apiKey }) : null;

type GenerateRequest = { system: string; user: string; schema: Record<string, unknown> };

/** Claude dengan structured outputs; balasan tetap divalidasi Zod di core. */
async function generate(request: GenerateRequest): Promise<unknown> {
  if (!anthropic) throw new Error('no_api_key');
  const response = await anthropic.messages.create({
    model,
    max_tokens: 4000,
    system: request.system,
    messages: [{ role: 'user', content: request.user }],
    output_config: { effort: 'low', format: { type: 'json_schema', schema: request.schema } },
  });
  if (response.stop_reason === 'refusal') throw new Error('refusal');
  if (response.stop_reason === 'max_tokens') throw new Error('max_tokens');
  const text = response.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('');
  return JSON.parse(text);
}

function must<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

const store = {
  async loadUser(userId: string) {
    const profile = must(
      await supabase
        .from('profiles')
        .select('timezone, locale, day_start_time')
        .eq('id', userId)
        .maybeSingle(),
    );
    if (!profile) return null;
    const settings = must(
      await supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
    );
    return { profile, settings };
  },

  async findReportId(userId: string, periodStart: string) {
    const row = must(
      await supabase
        .from('coach_reports')
        .select('id')
        .eq('user_id', userId)
        .eq('period_start', periodStart)
        .maybeSingle(),
    );
    return row?.id ?? null;
  },

  async loadRows(q: {
    userId: string;
    fromDay: string;
    fromInstant: string;
    sessionsSince: string;
    finance: { periodStart: string; fromInstant: string } | null;
  }) {
    const own = (table: string, columns: string) =>
      supabase.from(table).select(columns).eq('user_id', q.userId);
    const [types, sessions, ledger, usage, apps, guardEvents, checkins, wakeLogs] =
      await Promise.all([
        own('activity_types', 'id, is_productive, weight, name'),
        own(
          'activity_sessions',
          'id, activity_type_id, source, started_at, ended_at, paused_seconds, active_seconds, idle_seconds, idle_kept_seconds, focus_rating, deleted_at',
        )
          .gte('started_at', q.sessionsSince)
          .is('deleted_at', null),
        own('quota_ledger', 'ledger_date, delta_minutes, deleted_at').gte('ledger_date', q.fromDay),
        own('app_usage_daily', 'device_id, usage_date, app_id, foreground_seconds, is_limited').gte(
          'usage_date',
          q.fromDay,
        ),
        own('guard_apps', 'app_id, display_name, category, deleted_at'),
        own('guard_events', 'occurred_at, kind')
          .gte('occurred_at', q.fromInstant)
          .in('kind', ['lazy_lock', 'emergency_unlock', 'quota_exhausted']),
        own('checkins', 'source, occurrence_date, status, deleted_at').gte(
          'occurrence_date',
          q.fromDay,
        ),
        own('wake_logs', '*').gte('scheduled_for', q.fromInstant),
      ]).then((results) => results.map(must));

    let finance = null;
    if (q.finance) {
      const [pockets, incomes, expenses, transfers] = await Promise.all([
        own('finance_pockets', 'id, parent_id, name, is_archived, deleted_at'),
        own('finance_incomes', 'amount, allocation, period_start, deleted_at').gte(
          'period_start',
          q.finance.periodStart,
        ),
        own('finance_expenses', 'pocket_id, amount, spent_at, deleted_at').gte(
          'spent_at',
          q.finance.fromInstant,
        ),
        own(
          'finance_transfers',
          'from_pocket_id, to_pocket_id, to_goal_id, amount, kind, period_start, deleted_at',
        ).gte('period_start', q.finance.periodStart),
      ]).then((results) => results.map(must));
      finance = { pockets, incomes, expenses, transfers };
    }
    return { types, sessions, ledger, usage, apps, guardEvents, checkins, wakeLogs, finance };
  },

  async insertReport(row: Record<string, unknown>) {
    const { data, error } = await supabase.from('coach_reports').insert(row).select('id').single();
    if (error?.code === '23505') return { id: null, duplicate: true }; // unique (user_id, period_start)
    if (error) throw new Error(error.message);
    return { id: data.id as string, duplicate: false };
  },

  async listCoachUserIds() {
    const rows = must(
      await supabase.from('user_settings').select('user_id').eq('coach->>enabled', 'true'),
    );
    return rows.map((row: { user_id: string }) => row.user_id);
  },
};

async function verifyUser(token: string): Promise<string | null> {
  const { data, error } = await supabase.auth.getUser(token);
  return error ? null : (data.user?.id ?? null);
}

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const result = await handleCoachRequest(
      {
        method: req.method,
        authorization: req.headers.get('authorization'),
        cronSecret: req.headers.get('x-cron-secret'),
      },
      {
        store,
        now: new Date(),
        generate: anthropic ? generate : null,
        model: anthropic ? model : null,
        expectedCronSecret: Deno.env.get('COACH_CRON_SECRET') ?? null,
        verifyUser,
        log: (message: string) => console.log(message),
      },
    );
    return Response.json(result.body, { status: result.status, headers: cors });
  } catch (error) {
    console.error('coach-weekly gagal', error instanceof Error ? error.message : error);
    return Response.json({ error: 'internal' }, { status: 500, headers: cors });
  }
});
