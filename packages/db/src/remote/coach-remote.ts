/**
 * Tombol "Buat laporan minggu ini" (04 §7): memanggil Edge Function `coach-weekly` dengan JWT
 * pengguna. Laporannya sendiri masuk lewat sync biasa (`coach_reports`, hanya-baca bagi pengguna).
 */
import { coachFunctionReplySchema } from '@lazy-breaker/core';
import type { LbSupabaseClient } from './supabase-client';

export type CoachRequestResult =
  | { kind: 'created' | 'exists'; reportId: string | null }
  | { kind: 'disabled' | 'offline' | 'error' };

export interface CoachRemote {
  requestWeeklyReport(): Promise<CoachRequestResult>;
}

/** Status HTTP + isi balasan fungsi → hasil untuk UI. Status 0 = gagal terhubung. */
export function classifyCoachReply(status: number, body: unknown): CoachRequestResult {
  const reportId = coachFunctionReplySchema.safeParse(body).data?.reportId ?? null;
  if (status === 201) return { kind: 'created', reportId };
  if (status === 409) return { kind: 'exists', reportId };
  if (status === 403) return { kind: 'disabled' };
  if (status === 0) return { kind: 'offline' };
  return { kind: 'error' };
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export class SupabaseCoachRemote implements CoachRemote {
  constructor(private readonly client: LbSupabaseClient) {}

  async requestWeeklyReport(): Promise<CoachRequestResult> {
    try {
      const reply = await this.client.functions.invoke<unknown>('coach-weekly', {
        method: 'POST',
        body: {},
      });
      const error: unknown = reply.error;
      if (!error) return classifyCoachReply(reply.response?.status ?? 201, reply.data);
      // FunctionsHttpError membawa Response asli (409 = sudah ada, 403 = belum opt-in).
      const context: unknown = (error as { context?: unknown }).context;
      if (context instanceof Response)
        return classifyCoachReply(context.status, await readJson(context));
      return { kind: 'offline' };
    } catch {
      return { kind: 'offline' };
    }
  }
}
