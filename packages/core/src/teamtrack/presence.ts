/**
 * Status langsung anggota ruang (11-fitur-tim §5.2). Sumber utama Realtime Presence; bila belum
 * tersambung, sesi berjalan hasil sync menjadi cadangan (terlambat ≤ 30 detik).
 */
export type PresenceStatus = 'working' | 'idle' | 'online';
export type MemberStatus = PresenceStatus | 'offline';

/** Muatan yang dikirim setiap klien ke kanal `space:{id}`. */
export interface PresencePayload {
  user_id: string;
  status: PresenceStatus;
  card_id: string | null;
  started_at: string | null;
  platform: string;
}

export interface RunningSessionLite {
  user_id: string;
  space_id: string;
  card_id: string | null;
  started_at: string;
}

export interface MemberLiveStatus {
  userId: string;
  status: MemberStatus;
  cardId: string | null;
  startedAt: string | null;
  source: 'live' | 'sync';
}

const BUSY: Record<PresenceStatus, number> = { working: 3, idle: 2, online: 1 };

export function memberStatuses(input: {
  spaceId: string;
  members: readonly string[];
  presence: readonly PresencePayload[];
  runningSessions: readonly RunningSessionLite[];
  /** Yang sedang melihat daftarnya: pasti sedang membuka aplikasi walau Realtime belum tersambung. */
  selfId?: string | undefined;
}): MemberLiveStatus[] {
  const live = new Map<string, PresencePayload>();
  for (const p of input.presence) {
    const current = live.get(p.user_id);
    if (!current || BUSY[p.status] > BUSY[current.status]) live.set(p.user_id, p);
  }
  return input.members.map((userId) => {
    const p = live.get(userId);
    if (p) {
      return {
        userId,
        status: p.status,
        cardId: p.card_id,
        startedAt: p.started_at,
        source: 'live',
      };
    }
    const running = input.runningSessions.find(
      (s) => s.user_id === userId && s.space_id === input.spaceId,
    );
    return running
      ? {
          userId,
          status: 'working',
          cardId: running.card_id,
          startedAt: running.started_at,
          source: 'sync',
        }
      : {
          userId,
          status: userId === input.selfId ? 'online' : 'offline',
          cardId: null,
          startedAt: null,
          source: 'sync',
        };
  });
}
