import type { SyncTableName } from '@lazy-breaker/core';
import type { TableMeta } from '../local/table-meta';

export type Row = Record<string, unknown>;

export type PushResult =
  | { id: string; ok: true }
  | { id: string; ok: false; permanent: boolean; code: string; message: string };

/** Posisi pull terakhir: pasangan (updated_at, pk) supaya baris ber-updated_at kembar tidak terlewat. */
export interface PullCursor {
  updatedAt: string;
  id: string;
}

/** Pembatas tarikan: satu ruang saja (tarik penuh saat bergabung ke ruang, 11-fitur-tim §7.4). */
export interface PullFilter {
  spaceId: string;
}

/** Kolom penanda ruang per tabel. */
export function spaceColumn(table: SyncTableName): string {
  return table === 'spaces' ? 'id' : 'space_id';
}

/**
 * Pintu ke server. Sync engine hanya mengenal antarmuka ini, sehingga bisa diuji dengan
 * gateway palsu di memori (mirip Repository pattern di Laravel).
 */
export interface RemoteGateway {
  /** Kirim baris; hasil per baris, urut sama dengan `rows`. Lempar `GatewayNetworkError` jika offline. */
  push(table: SyncTableName, rows: Row[], meta: TableMeta): Promise<PushResult[]>;
  /**
   * Baris dengan (updated_at, pk) > cursor, urut naik, maksimal `limit`. `filter.spaceId` =
   * hanya baris satu ruang (`spaces`: id-nya; tabel lain: kolom space_id).
   */
  pullSince(
    table: SyncTableName,
    cursor: PullCursor | null,
    limit: number,
    meta: TableMeta,
    filter?: PullFilter,
  ): Promise<Row[]>;
}

/** Server tidak terjangkau (offline, DNS, timeout). Data lokal tetap aman; sync dicoba lagi nanti. */
export class GatewayNetworkError extends Error {
  constructor(message = 'Server tidak terjangkau') {
    super(message);
    this.name = 'GatewayNetworkError';
  }
}
