import { wakeAlarmsRowSchema, wakeupSettingsSchema } from '@lazy-breaker/core';
import { describe, expect, it } from 'vitest';
import {
  defaultDraft,
  draftFromLink,
  draftFromRow,
  draftToRow,
  needsCamera,
  nextOnceDate,
  validateDraft,
} from './alarm-draft';

const settings = wakeupSettingsSchema.parse({});
const NOW = new Date('2026-12-07T14:00:00.000Z'); // Senin 21:00 WIB
const ctx = { now: NOW, timeZone: 'Asia/Jakarta' };
const meta = {
  id: '77777777-7777-4777-8777-777777777777',
  user_id: '11111111-1111-4111-8111-111111111111',
  created_at: '2026-12-01T00:00:00.000Z',
  updated_at: '2026-12-01T00:00:00.000Z',
  deleted_at: null,
};

describe('draft alarm', () => {
  it('default: Sen–Jum 05:00, tantangan dari pengaturan (wajah + matematika)', () => {
    const draft = { ...defaultDraft(settings), label: 'Bangun' };
    expect(validateDraft(draft)).toEqual([]);
    const row = draftToRow(draft, ctx);
    expect(wakeAlarmsRowSchema.parse({ ...meta, ...row })).toMatchObject(row);
    expect(row.challenges).toEqual([
      { type: 'face', holdSeconds: 3, requireEyesOpen: true },
      { type: 'math', questions: 3, difficulty: 'medium' },
    ]);
  });

  it('bolak-balik baris → draf → baris tidak mengubah isi', () => {
    const draft = {
      ...defaultDraft(settings),
      label: 'Subuh',
      timeMode: 'linked_prayer' as const,
      offsetMinutes: -15,
      challenges: ['math' as const],
    };
    const row = { ...meta, ...draftToRow(draft, ctx) };
    expect(draftToRow(draftFromRow(row, settings), ctx)).toEqual(draftToRow(draft, ctx));
    expect(row).toMatchObject({ alarm_time: null, linked_prayer: 'subuh', offset_minutes: -15 });
  });

  it('tanpa hari ulang = sekali: hari ini bila belum lewat, selain itu besok', () => {
    expect(nextOnceDate('22:00', NOW, 'Asia/Jakarta')).toBe('2026-12-07');
    expect(nextOnceDate('05:00', NOW, 'Asia/Jakarta')).toBe('2026-12-08');
    const row = draftToRow({ ...defaultDraft(settings), label: 'x', repeatDays: [] }, ctx);
    expect(row).toMatchObject({ once_date: '2026-12-08', repeat_days: [] });
  });

  it('validasi: label, event tertaut, minimal satu tantangan', () => {
    const draft = {
      ...defaultDraft(settings),
      timeMode: 'linked_event' as const,
      challenges: [],
    };
    expect(validateDraft(draft)).toEqual(['labelRequired', 'eventRequired', 'challengeRequired']);
  });

  it('alarm lama berisi pose/dance/benda (About #132) dibuka sebagai wajah + matematika', () => {
    const row = wakeAlarmsRowSchema.parse({
      ...meta,
      ...draftToRow({ ...defaultDraft(settings), label: 'Lama' }, ctx),
      challenges: [
        { type: 'dance', steps: 4, holdSeconds: 2 },
        { type: 'face', holdSeconds: 3, requireEyesOpen: true },
      ],
    });
    expect(draftFromRow(row, settings).challenges).toEqual(['face']);
  });

  it('dibuka dari sebuah jadwal: nama, jadwal, dan jamnya sudah terisi', () => {
    const base = defaultDraft(settings);
    const events = [{ id: 'e1', title: 'Kuliah' }];
    const open = (query: string) => draftFromLink(new URLSearchParams(query), base, events);
    expect(open('event=e1&anchor=start&offset=-65')).toMatchObject({
      label: 'Kuliah',
      timeMode: 'linked_event',
      linkedEventId: 'e1',
      linkedAnchor: 'start',
      offsetMinutes: -65,
    });
    expect(open('event=e1&anchor=end&offset=999').offsetMinutes).toBe(base.offsetMinutes);
    expect(open('event=lain&offset=-65')).toBe(base);
  });

  it('kamera dibutuhkan kecuali hanya matematika', () => {
    expect(needsCamera([{ type: 'math' }])).toBe(false);
    expect(needsCamera([{ type: 'math' }, { type: 'face' }])).toBe(true);
  });
});
