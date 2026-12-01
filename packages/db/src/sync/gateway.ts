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

/**
 * Pintu ke server. Sync engine hanya mengenal antarmuka ini, sehingga bisa diuji dengan
 * gateway palsu di memori (mirip Repository pattern di Laravel).
 */
export interface RemoteGateway {
  /** Kirim baris; hasil per baris, urut sama dengan `rows`. Lempar `GatewayNetworkError` jika offline. */
  push(table: SyncTableName, rows: Row[], meta: TableMeta): Promise<PushResult[]>;
  /** Baris dengan (updated_at, pk) > cursor, urut naik, maksimal `limit`. */
  pullSince(
    table: SyncTableName,
    cursor: PullCursor | null,
    limit: number,
    meta: TableMeta,
  ): Promise<Row[]>;
}

/** Server tidak terjangkau (offline, DNS, timeout). Data lokal tetap aman; sync dicoba lagi nanti. */
export class GatewayNetworkError extends Error {
  constructor(message = 'Server tidak terjangkau') {
    super(message);
    this.name = 'GatewayNetworkError';
  }
}
