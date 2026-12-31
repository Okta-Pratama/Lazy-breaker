/**
 * Asisten (docs/blueprint/13-asisten.md): bertanya lewat Edge Function `assistant`, sisa jatah dan
 * pengaturan admin lewat fungsi database. Tidak ikut sync: semuanya hanya berguna saat online.
 */
import {
  assistantFunctionErrorSchema,
  assistantFunctionReplySchema,
  assistantStatusSchema,
  assistantSummarySchema,
  type AssistantLimits,
  type AssistantReply,
  type AssistantRequest,
  type AssistantRest,
  type AssistantStatus,
  type AssistantSummary,
} from '@lazy-breaker/core';
import type { LbSupabaseClient } from './supabase-client';

export type AssistantAnswer =
  | { kind: 'reply'; reply: AssistantReply }
  | { kind: 'rest'; reason: AssistantRest }
  /** Hanya bisa diselesaikan admin: kunci DeepSeek ditolak, atau saldonya habis. */
  | { kind: 'bad_key' | 'no_balance' }
  /** `no_consent` juga berarti persetujuannya belum sampai ke server. */
  | { kind: 'no_consent' | 'not_ready' | 'wrong_clock' | 'offline' | 'error' };

export interface AssistantRemote {
  ask(request: AssistantRequest): Promise<AssistantAnswer>;
  status(): Promise<AssistantStatus>;
  /** Hanya admin; yang lain ditolak server. */
  summary(): Promise<AssistantSummary>;
  saveLimits(limits: AssistantLimits): Promise<void>;
}

const REST: readonly string[] = ['off', 'budget', 'photos', 'messages'] satisfies AssistantRest[];
const isRest = (reason: string): reason is AssistantRest => REST.includes(reason);

/** Status HTTP + isi balasan fungsi → hasil untuk UI. Status 0 = gagal terhubung. */
export function classifyAssistantReply(status: number, body: unknown): AssistantAnswer {
  if (status === 0) return { kind: 'offline' };
  const success = assistantFunctionReplySchema.safeParse(body);
  if (status === 200) {
    return success.success ? { kind: 'reply', reply: success.data.reply } : { kind: 'error' };
  }
  const reason = assistantFunctionErrorSchema.safeParse(body).data?.error ?? '';
  if (status === 429 && isRest(reason)) return { kind: 'rest', reason };
  if (status === 403) return { kind: 'no_consent' };
  if (reason === 'ai_key') return { kind: 'bad_key' };
  if (reason === 'ai_balance') return { kind: 'no_balance' };
  // 404 = fungsinya belum dipasang di server ini.
  if (status === 503 || status === 404) return { kind: 'not_ready' };
  if (reason === 'wrong_clock') return { kind: 'wrong_clock' };
  return { kind: 'error' };
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function unwrap(reply: { data: unknown; error: { message: string } | null }): unknown {
  if (reply.error) throw new Error(reply.error.message);
  return reply.data;
}

export class SupabaseAssistantRemote implements AssistantRemote {
  constructor(private readonly client: LbSupabaseClient) {}

  async ask(request: AssistantRequest): Promise<AssistantAnswer> {
    try {
      const reply = await this.client.functions.invoke<unknown>('assistant', {
        method: 'POST',
        body: request,
      });
      const error: unknown = reply.error;
      if (!error) return classifyAssistantReply(200, reply.data);
      const context: unknown = (error as { context?: unknown }).context;
      return context instanceof Response
        ? classifyAssistantReply(context.status, await readJson(context))
        : { kind: 'offline' };
    } catch {
      return { kind: 'offline' };
    }
  }

  async status(): Promise<AssistantStatus> {
    return assistantStatusSchema.parse(unwrap(await this.client.rpc('assistant_status')));
  }

  async summary(): Promise<AssistantSummary> {
    return assistantSummarySchema.parse(unwrap(await this.client.rpc('assistant_admin_summary')));
  }

  async saveLimits(limits: AssistantLimits): Promise<void> {
    unwrap(
      await this.client.rpc('assistant_set_limits', {
        p_money: limits.moneyAccess,
        p_plans: limits.plansAccess,
        p_photos: limits.photosPerDay,
        p_messages: limits.messagesPerDay,
        p_budget_micros: limits.monthlyBudgetMicros,
      }),
    );
  }
}
