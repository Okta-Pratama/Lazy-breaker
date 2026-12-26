import { describe, expect, it } from 'vitest';
import { memberStatuses } from './presence';

const SPACE = 's1';
const A = 'a';
const B = 'b';
const C = 'c';

describe('memberStatuses', () => {
  it('Presence menang; tanpa Presence, sesi berjalan di ruang ini jadi cadangan', () => {
    const result = memberStatuses({
      spaceId: SPACE,
      members: [A, B, C],
      presence: [
        {
          user_id: A,
          status: 'idle',
          card_id: 'k1',
          started_at: '2026-12-10T08:00:00Z',
          platform: 'web',
        },
      ],
      runningSessions: [
        { user_id: A, space_id: SPACE, card_id: 'k1', started_at: '2026-12-10T08:00:00Z' },
        { user_id: B, space_id: SPACE, card_id: 'k2', started_at: '2026-12-10T09:00:00Z' },
      ],
    });
    expect(result).toEqual([
      {
        userId: A,
        status: 'idle',
        cardId: 'k1',
        startedAt: '2026-12-10T08:00:00Z',
        source: 'live',
      },
      {
        userId: B,
        status: 'working',
        cardId: 'k2',
        startedAt: '2026-12-10T09:00:00Z',
        source: 'sync',
      },
      { userId: C, status: 'offline', cardId: null, startedAt: null, source: 'sync' },
    ]);
  });

  it('diriku sendiri tidak pernah "offline": aku sedang membuka aplikasinya', () => {
    const result = memberStatuses({
      spaceId: SPACE,
      members: [A, B],
      presence: [],
      runningSessions: [],
      selfId: A,
    });
    expect(result.map((s) => s.status)).toEqual(['online', 'offline']);
  });

  it('sesi di ruang lain tidak pernah dipakai (privasi)', () => {
    const [b] = memberStatuses({
      spaceId: SPACE,
      members: [B],
      presence: [],
      runningSessions: [
        { user_id: B, space_id: 'pribadi', card_id: null, started_at: '2026-12-10T09:00:00Z' },
      ],
    });
    expect(b?.status).toBe('offline');
  });

  it('Presence "online" tanpa timer tetap online; anggota bukan daftar diabaikan', () => {
    const result = memberStatuses({
      spaceId: SPACE,
      members: [A],
      presence: [
        { user_id: A, status: 'online', card_id: null, started_at: null, platform: 'android' },
        {
          user_id: 'orang-luar',
          status: 'working',
          card_id: 'k',
          started_at: '2026-12-10T08:00:00Z',
          platform: 'web',
        },
      ],
      runningSessions: [],
    });
    expect(result).toEqual([
      { userId: A, status: 'online', cardId: null, startedAt: null, source: 'live' },
    ]);
  });

  it('beberapa perangkat satu anggota: status paling sibuk yang dipakai', () => {
    const [a] = memberStatuses({
      spaceId: SPACE,
      members: [A],
      presence: [
        { user_id: A, status: 'online', card_id: null, started_at: null, platform: 'android' },
        {
          user_id: A,
          status: 'working',
          card_id: 'k1',
          started_at: '2026-12-10T08:00:00Z',
          platform: 'web',
        },
      ],
      runningSessions: [],
    });
    expect(a?.status).toBe('working');
  });
});
