import type { SyncTableName } from '@lazy-breaker/core';

import type { TableMeta } from '../local/table-meta';
import type { LbSupabaseClient } from './supabase-client';
import {
  GatewayNetworkError,
  spaceColumn,
  type PullCursor,
  type PullFilter,
  type PushResult,
  type RemoteGateway,
  type Row,
} from '../sync/gateway';

interface PostgrestFailure {
  code?: string;
  message: string;
}

interface PostgrestReply {
  error: PostgrestFailure | null;
  status: number;
}

/**
 * Klasifikasi error PostgREST (01-arsitektur §4.4):
 * - status 0 / tanpa kode → jaringan putus → lempar GatewayNetworkError (sync dicoba lagi nanti)
 * - 5xx, 408, 429, 401 (token kedaluwarsa, akan di-refresh) → sementara
 * - PGRST204/PGRST205 (kolom/tabel belum ada di cache skema) → sementara: terjadi saat kode lebih
 *   baru dari migration di cloud; baris tetap antre dan terkirim setelah migration diterapkan
 * - selain itu (RLS 42501, constraint 23xxx, data 22xxx, PGRST…) → permanen → outbox_dead
 */
const SCHEMA_LAG_OR_AUTH_CODES = new Set(['PGRST301', 'PGRST204', 'PGRST205']);

export function classifyFailure(reply: PostgrestReply): { permanent: boolean; code: string } {
  const code = reply.error?.code ?? '';
  if (reply.status === 0 && code === '') throw new GatewayNetworkError(reply.error?.message);
  const transientStatus =
    reply.status >= 500 ||
    [401, 408, 429].includes(reply.status) ||
    SCHEMA_LAG_OR_AUTH_CODES.has(code);
  return { permanent: !transientStatus, code: code || String(reply.status) };
}

/** Isi PATCH mode `update`: hanya kolom yang boleh diubah klien bila tabel membatasinya. */
export function updatePayload(row: Row, meta: Pick<TableMeta, 'updateColumns'>): Row {
  if (!meta.updateColumns) return row;
  return Object.fromEntries(
    Object.entries(row).filter(([key]) => meta.updateColumns?.includes(key)),
  );
}

/** Nilai di dalam filter `or=(...)` PostgREST perlu diapit kutip jika berisi karakter khusus. */
const quote = (value: string) => `"${value.replace(/"/g, '\\"')}"`;

/** RemoteGateway untuk Supabase (PostgREST). RLS di server menjamin pengguna hanya menyentuh datanya. */
export class SupabaseGateway implements RemoteGateway {
  constructor(private readonly client: LbSupabaseClient) {}

  async push(table: SyncTableName, rows: Row[], meta: TableMeta): Promise<PushResult[]> {
    if (meta.pushMode === 'update') {
      const results: PushResult[] = [];
      for (const row of rows) results.push(await this.updateOne(table, row, meta));
      return results;
    }

    const batch = await this.client.from(table).upsert(rows, { onConflict: meta.pk });
    if (!batch.error) return rows.map((r) => ({ id: String(r[meta.pk]), ok: true }));
    const verdict = classifyFailure(batch);
    if (!verdict.permanent) {
      return rows.map((r) => ({
        id: String(r[meta.pk]),
        ok: false,
        permanent: false,
        code: verdict.code,
        message: batch.error.message,
      }));
    }
    // Satu baris buruk menggagalkan seluruh batch: kirim ulang satu per satu agar
    // hanya baris yang benar-benar ditolak yang masuk antrean gagal.
    const results: PushResult[] = [];
    for (const row of rows) {
      const one = await this.client.from(table).upsert(row, { onConflict: meta.pk });
      results.push(this.toResult(row, meta, one));
    }
    return results;
  }

  async pullSince(
    table: SyncTableName,
    cursor: PullCursor | null,
    limit: number,
    meta: TableMeta,
    filter?: PullFilter,
  ): Promise<Row[]> {
    let query = this.client.from(table).select('*');
    if (filter) query = query.eq(spaceColumn(table), filter.spaceId);
    if (cursor) {
      const at = quote(cursor.updatedAt);
      query = query.or(
        `updated_at.gt.${at},and(updated_at.eq.${at},${meta.pk}.gt.${quote(cursor.id)})`,
      );
    }
    const reply = await query
      .order('updated_at', { ascending: true })
      .order(meta.pk, { ascending: true })
      .limit(limit);
    if (reply.error) {
      classifyFailure(reply); // melempar GatewayNetworkError jika offline
      throw new Error(`Gagal menarik ${table}: ${reply.error.message}`);
    }
    return reply.data as Row[];
  }

  private async updateOne(table: SyncTableName, row: Row, meta: TableMeta): Promise<PushResult> {
    const id = String(row[meta.pk]);
    const reply = await this.client
      .from(table)
      .update(updatePayload(row, meta))
      .eq(meta.pk, id)
      .select(meta.pk);
    if (!reply.error && reply.data.length === 0) {
      return { id, ok: false, permanent: true, code: 'PGRST116', message: 'Baris tidak ditemukan' };
    }
    return this.toResult(row, meta, reply);
  }

  private toResult(row: Row, meta: TableMeta, reply: PostgrestReply): PushResult {
    const id = String(row[meta.pk]);
    if (!reply.error) return { id, ok: true };
    const verdict = classifyFailure(reply);
    return {
      id,
      ok: false,
      permanent: verdict.permanent,
      code: verdict.code,
      message: reply.error.message,
    };
  }
}
