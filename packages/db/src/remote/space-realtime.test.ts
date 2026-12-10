import { describe, expect, it } from 'vitest';
import { parsePresenceState } from './space-realtime';

const A = '11111111-1111-4111-8111-111111111111';
const CARD = '22222222-2222-4222-8222-222222222222';

describe('parsePresenceState', () => {
  it('meratakan status per kunci dan membuang muatan yang tidak valid', () => {
    const valid = {
      user_id: A,
      status: 'working',
      card_id: CARD,
      started_at: '2026-12-10T08:00:00.000Z',
      platform: 'web',
      presence_ref: 'x',
    };
    expect(
      parsePresenceState({
        a: [valid, { ...valid, status: 'mengintip' }],
        b: [{ user_id: 'bukan-uuid', status: 'online' }, null],
      }),
    ).toEqual([
      {
        user_id: A,
        status: 'working',
        card_id: CARD,
        started_at: '2026-12-10T08:00:00.000Z',
        platform: 'web',
      },
    ]);
  });
});
