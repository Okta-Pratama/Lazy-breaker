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
  onChange(row?: ChangedRow): void;
  onConnection?(connected: boolean): void;
}

export interface SpaceLive {
  /** Status saya di ruang ini; `null` = berhenti terlihat. */
  setStatus(payload: PresencePayload | null): void;
  close(): void;
}

/** Baris yang berubah di server menurut bel Realtime. */
export interface ChangedRow {
  table: string;
  id: string;
}

/** Baris mana yang berubah, untuk mengenali kiriman sendiri; `undefined` bila tidak diketahui. */
export function changedRow(payload: { table: string; new: unknown }): ChangedRow | undefined {
  const row = (payload.new ?? {}) as Record<string, unknown>;
  const id = row[payload.table === 'user_settings' ? 'user_id' : 'id'];
  return typeof id === 'string' ? { table: payload.table, id } : undefined;
}

export interface OwnChangeHandlers {
  onChange(row?: ChangedRow): void;
  onConnection?(connected: boolean): void;
}

export interface SpaceRealtime {
  join(spaceId: string, handlers: SpaceLiveHandlers): SpaceLive;
  /**
   * Ruang Pribadi (About #153): bel pintu untuk perubahan baris milik `userId` di tabel pribadi,
   * dari perangkat lain. Sama seperti ruang tim, aplikasi cukup menjalankan sync.
   */
  watchOwn(userId: string, handlers: OwnChangeHandlers): { close(): void };
}

/** Tabel ruang tim yang perubahannya memicu sync (sama dengan publication di migration 5C). */
export const SPACE_REALTIME_TABLES = [
  'boards',
  'board_columns',
  'cards',
  'whiteboard_frames',
  'card_comments',
  'card_attachments',
  'space_projects',
  'space_money',
  'activity_sessions',
  'space_activity',
  'space_members',
  'space_meetings',
  'space_meeting_replies',
  'notebooks',
  'notebook_pages',
] as const;

/**
 * Tabel pribadi yang dipantau (sama dengan publication di migration personal_realtime). `devices`
 * sengaja tidak: diperbarui setiap sync, jadi bel di perangkat lain memicu sync yang memperbarui
 * devices lagi (loop). Tabel tim ikut dengan filter `user_id`, untuk baris pribadi milik sendiri.
 */
export const PERSONAL_REALTIME_TABLES = [
  'events',
  'event_exceptions',
  'checkins',
  'boards',
  'board_columns',
  'cards',
  'activity_sessions',
  'activity_types',
  'goals',
  'books',
  'reading_progress',
  'book_annotations',
  'whiteboards',
  'whiteboard_frames',
  'design_components',
  'finance_goals',
  'finance_pockets',
  'finance_incomes',
  'finance_expenses',
  'finance_transfers',
  'user_settings',
  'wake_alarms',
  'quota_ledger',
  'coach_reports',
  'profiles',
] as const;

/** Langganan postgres_changes per tabel; `profiles` memakai `id` sebagai pemilik. */
export function personalSubscriptions(userId: string) {
  return PERSONAL_REALTIME_TABLES.map((table) => ({
    event: '*' as const,
    schema: 'public',
    table,
    filter: `${table === 'profiles' ? 'id' : 'user_id'}=eq.${userId}`,
  }));
}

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
          (payload) => handlers.onChange(changedRow(payload)),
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

  watchOwn(userId: string, handlers: OwnChangeHandlers): { close(): void } {
    const life = { closed: false };
    let channel: RealtimeChannel | null = null;
    void (async () => {
      // postgres_changes disaring RLS memakai token sesi, jadi token dipasang sebelum bergabung.
      await this.client.realtime.setAuth();
      if (life.closed) return;
      // Kanal biasa (bukan privat): tidak ada Presence/broadcast di sini, dan setiap event sudah
      // disaring RLS tabelnya sehingga hanya baris milik pengguna ini yang sampai.
      const ch = this.client.channel(`own:${userId}`);
      for (const subscription of personalSubscriptions(userId)) {
        ch.on('postgres_changes', subscription, (payload) =>
          handlers.onChange(changedRow(payload)),
        );
      }
      ch.subscribe((state) => {
        handlers.onConnection?.(state === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED);
      });
      channel = ch;
    })().catch((error: unknown) => {
      console.error('Realtime pribadi gagal tersambung; memakai sync 30 detik', error);
      handlers.onConnection?.(false);
    });
    return {
      close: () => {
        life.closed = true;
        if (channel) void this.client.removeChannel(channel);
      },
    };
  }
}
