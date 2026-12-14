import { presencePayloadSchema, type PresencePayload } from '@lazy-breaker/core';
import { REALTIME_SUBSCRIBE_STATES, type RealtimeChannel } from '@supabase/supabase-js';
import type { LbSupabaseClient } from './supabase-client';

/**
 * Realtime per ruang tim (11-fitur-tim §5.2). Satu kanal privat `space:{id}` membawa:
 * - **Presence**: status langsung anggota (tidak disimpan di database).
 * - **postgres_changes** tabel ruang tim: hanya "bel pintu" agar aplikasi menjalankan sync saat
 *   itu juga. Data tetap masuk lewat sync engine, jadi tidak ada jalur tulis kedua ke Dexie.
 * Analogi Laravel: kanal privat Echo (`Broadcast::channel('space.{id}', ...)`) yang memeriksa
 * keanggotaan; di sini pemeriksaannya policy `realtime.messages` (About #100).
 */
export interface SpaceLiveHandlers {
  onPresence(list: PresencePayload[]): void;
  onChange(): void;
  onConnection?(connected: boolean): void;
}

export interface SpaceLive {
  /** Status saya di ruang ini; `null` = berhenti terlihat. */
  setStatus(payload: PresencePayload | null): void;
  close(): void;
}

export interface SpaceRealtime {
  join(spaceId: string, handlers: SpaceLiveHandlers): SpaceLive;
}

/** Tabel ruang tim yang perubahannya memicu sync (sama dengan publication di migration 5C). */
export const SPACE_REALTIME_TABLES = [
  'boards',
  'board_columns',
  'cards',
  'card_comments',
  'activity_sessions',
  'space_activity',
  'space_members',
] as const;

/** Muatan Presence dari klien lain: buang yang tidak valid, jangan sampai merusak layar. */
export function parsePresenceState(state: Record<string, unknown[]>): PresencePayload[] {
  const out: PresencePayload[] = [];
  for (const entries of Object.values(state)) {
    for (const entry of entries) {
      const parsed = presencePayloadSchema.safeParse(entry);
      if (parsed.success) out.push(parsed.data);
    }
  }
  return out;
}

export class SupabaseSpaceRealtime implements SpaceRealtime {
  constructor(private readonly client: LbSupabaseClient) {}

  join(spaceId: string, handlers: SpaceLiveHandlers): SpaceLive {
    // Objek: analisis alur TS tidak melihat perubahan dari `close()` di dalam closure async.
    const life = { closed: false };
    let subscribed = false;
    let status: PresencePayload | null = null;
    let channel: RealtimeChannel | null = null;

    const publish = () => {
      if (!channel || !subscribed) return;
      void (status ? channel.track(status) : channel.untrack());
    };

    void (async () => {
      // Kanal privat butuh token sesi di koneksi Realtime sebelum bergabung.
      await this.client.realtime.setAuth();
      if (life.closed) return;
      const ch = this.client.channel(`space:${spaceId}`, { config: { private: true } });
      ch.on('presence', { event: 'sync' }, () => {
        handlers.onPresence(parsePresenceState(ch.presenceState()));
      });
      for (const table of SPACE_REALTIME_TABLES) {
        ch.on(
          'postgres_changes',
          { event: '*', schema: 'public', table, filter: `space_id=eq.${spaceId}` },
          () => handlers.onChange(),
        );
      }
      ch.subscribe((state) => {
        subscribed = state === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED;
        handlers.onConnection?.(subscribed);
        if (subscribed) publish();
      });
      channel = ch;
    })().catch((error: unknown) => {
      console.error('Realtime ruang gagal tersambung; status memakai sync 30 detik', error);
      handlers.onConnection?.(false);
    });

    return {
      setStatus(payload) {
        status = payload;
        publish();
      },
      close: () => {
        life.closed = true;
        if (channel) void this.client.removeChannel(channel);
      },
    };
  }
}
