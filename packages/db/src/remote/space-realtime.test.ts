import { describe, expect, it } from 'vitest';
import { changedRow, parsePresenceState, personalSubscriptions } from './space-realtime';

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

describe('changedRow', () => {
  it('memakai kunci tabelnya; baris yang dihapus tidak dikenali', () => {
    expect(changedRow({ table: 'cards', new: { id: CARD, user_id: A } })).toEqual({
      table: 'cards',
      id: CARD,
    });
    expect(changedRow({ table: 'user_settings', new: { user_id: A } })).toEqual({
      table: 'user_settings',
      id: A,
    });
    expect(changedRow({ table: 'cards', new: {} })).toBeUndefined();
    expect(changedRow({ table: 'cards', new: null })).toBeUndefined();
  });
});

describe('personalSubscriptions', () => {
  it('memantau baris milik pengguna saja; profiles lewat id; devices tidak dipantau', () => {
    const subs = personalSubscriptions(A);
    expect(subs.find((s) => s.table === 'events')).toEqual({
      event: '*',
      schema: 'public',
      table: 'events',
      filter: `user_id=eq.${A}`,
    });
    expect(subs.find((s) => s.table === 'profiles')?.filter).toBe(`id=eq.${A}`);
    expect(subs.map((s) => s.table)).not.toContain('devices');
    expect(subs.map((s) => s.table)).not.toContain('app_usage_daily');
  });
});
