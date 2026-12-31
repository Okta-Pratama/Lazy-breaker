import { wakeAlarmsRowSchema, wakeupSettingsSchema } from '@lazy-breaker/core';
import { describe, expect, it } from 'vitest';
import {
  defaultDraft,
  draftFromLink,
  draftFromRow,
  draftToRow,
  momentChoices,
  momentKey,
  needsCamera,
  parseMoment,
  pickEvent,
  pickMode,
  STOP_MODES,
  stopMode,
  stopPatch,
  validateDraft,
  type AlarmDraft,
} from './alarm-draft';

const settings = wakeupSettingsSchema.parse({});
const NOW = new Date('2026-12-07T14:00:00.000Z'); // Senin 21:00 WIB
const ctx = { now: NOW, timeZone: 'Asia/Jakarta', name: 'Alarm' };
const meta = {
  id: '77777777-7777-4777-8777-777777777777',
  user_id: '11111111-1111-4111-8111-111111111111',
  created_at: '2026-12-01T00:00:00.000Z',
  updated_at: '2026-12-01T00:00:00.000Z',
  deleted_at: null,
};
const KULIAH = { id: 'e1', title: 'Kuliah', kind: 'recurring' as const };
const RAPAT = { id: 'e2', title: 'Rapat', kind: 'once' as const };
const TIDUR = { id: 'e3', title: 'Tidur', kind: 'sleep' as const };
const draftWith = (patch: Partial<AlarmDraft>): AlarmDraft => ({
  ...defaultDraft(settings),
  ...patch,
});

describe('draft alarm', () => {
  it('bawaan: Sen–Jum 05:00, tantangan dari pengaturan, langsung bisa disimpan', () => {
    const draft = defaultDraft(settings);
    expect(validateDraft(draft)).toEqual([]);
    const row = draftToRow(draft, ctx);
    expect(wakeAlarmsRowSchema.parse({ ...meta, ...row })).toMatchObject(row);
    expect(row.challenges).toEqual([
      { type: 'face', holdSeconds: 3, requireEyesOpen: true },
      { type: 'math', questions: 3, difficulty: 'medium' },
    ]);
  });

  it('nama boleh kosong: dipakai nama pengganti', () => {
    expect(draftToRow(draftWith({ label: '  ' }), ctx).label).toBe('Alarm');
    expect(draftToRow(draftWith({ label: ' Bangun ' }), ctx).label).toBe('Bangun');
  });

  it('bolak-balik baris → draf → baris tidak mengubah isi', () => {
    const draft = draftWith({
      label: 'Subuh',
      timeMode: 'linked_prayer',
      offsetMinutes: -15,
      challenges: ['math'],
    });
    const row = { ...meta, ...draftToRow(draft, ctx) };
    expect(draftToRow(draftFromRow(row, settings), ctx)).toEqual(draftToRow(draft, ctx));
    expect(row).toMatchObject({ alarm_time: null, linked_prayer: 'subuh', offset_minutes: -15 });
  });

  it('tanpa hari ulang = sekali: tanggal jam itu berikutnya', () => {
    const row = draftToRow(draftWith({ repeatDays: [] }), ctx);
    expect(row).toMatchObject({ once_date: '2026-12-08', repeat_days: [] });
  });

  it('alarm sekali untuk hari tertentu tidak pindah hari saat diubah', () => {
    const row = {
      ...meta,
      ...draftToRow(draftWith({ repeatDays: [], onceDate: '2026-12-20' }), ctx),
    };
    expect(row.once_date).toBe('2026-12-20');
    expect(draftToRow({ ...draftFromRow(row, settings), label: 'Ujian' }, ctx).once_date).toBe(
      '2026-12-20',
    );
    // Tanggal yang sudah lewat tidak dipakai lagi.
    const old = draftWith({ repeatDays: [], onceDate: '2026-12-01' });
    expect(draftToRow(old, ctx).once_date).toBe('2026-12-08');
  });

  it('yang wajib hanya jam, atau jadwalnya', () => {
    expect(validateDraft(draftWith({ time: '' }))).toEqual(['timeRequired']);
    expect(validateDraft(draftWith({ timeMode: 'linked_event' }))).toEqual(['eventRequired']);
    expect(validateDraft(draftWith({ timeMode: 'linked_prayer', time: '' }))).toEqual([]);
  });

  it('alarm lama berisi pose/dance/benda (About #132) dibuka dengan tantangan yang masih ada', () => {
    const old = (challenges: unknown[]) =>
      wakeAlarmsRowSchema.parse({
        ...meta,
        ...draftToRow(defaultDraft(settings), ctx),
        challenges,
      });
    const face = { type: 'face', holdSeconds: 3, requireEyesOpen: true };
    const dance = { type: 'dance', steps: 4, holdSeconds: 2 };
    expect(draftFromRow(old([dance, face]), settings).challenges).toEqual(['face']);
    // Tidak ada yang tersisa: tanpa tantangan alarmnya mati dengan sekali ketuk.
    expect(draftFromRow(old([dance]), settings).challenges).toEqual(settings.defaultChallenges);
  });

  it('kamera dibutuhkan kecuali hanya matematika', () => {
    expect(needsCamera([{ type: 'math' }])).toBe(false);
    expect(needsCamera([{ type: 'math' }, { type: 'face' }])).toBe(true);
  });
});

describe('cara mematikan', () => {
  it('satu pilihan mewakili tantangan dan urutannya', () => {
    for (const mode of STOP_MODES) {
      expect(stopMode({ ...defaultDraft(settings), ...stopPatch(mode) })).toBe(mode);
    }
    expect(stopPatch('random')).toEqual({
      challenges: ['face', 'math'],
      challengeMode: 'random_one',
    });
    expect(stopPatch('math')).toEqual({ challenges: ['math'], challengeMode: 'sequence' });
  });
});

describe('kapan berbunyi', () => {
  it('jadwal biasa: sebelum mulai, atau tepat saat mulai dan selesai', () => {
    const list = momentChoices('event', { anchor: 'start', offset: -10 }).map(momentKey);
    expect(list).toContain('start:-10');
    expect(list).toContain('start:0');
    expect(list.at(-1)).toBe('end:0');
    expect(list.filter((key) => key.startsWith('end'))).toEqual(['end:0']);
  });

  it('tidur: saat bangun lebih dulu, lalu sebelum tidur', () => {
    const list = momentChoices('sleep', { anchor: 'end', offset: 0 }).map(momentKey);
    expect(list).toEqual([
      'end:-30',
      'end:-15',
      'end:-10',
      'end:-5',
      'end:0',
      'start:-60',
      'start:-30',
      'start:-15',
      'start:0',
    ]);
  });

  it('sholat: sebelum dan sesudah waktunya', () => {
    const list = momentChoices('prayer', { anchor: 'start', offset: 0 }).map((m) => m.offset);
    expect(list).toEqual([...list].sort((a, b) => a - b));
    expect(Math.min(...list)).toBeLessThan(0);
    expect(Math.max(...list)).toBeGreaterThan(0);
  });

  it('nilai lama yang tidak lazim tetap ada di daftar, di urutannya', () => {
    const list = momentChoices('event', { anchor: 'start', offset: -65 }).map(momentKey);
    expect(list.indexOf('start:-65')).toBe(list.indexOf('start:-60') - 1);
    expect(momentChoices('event', { anchor: 'end', offset: -10 }).map(momentKey)).toContain(
      'end:-10',
    );
  });

  it('kunci pilihannya bisa dibaca kembali', () => {
    expect(parseMoment('end:-15')).toEqual({ anchor: 'end', offset: -15 });
    expect(parseMoment('start:0')).toEqual({ anchor: 'start', offset: 0 });
  });
});

describe('memilih jadwal', () => {
  it('jadwal biasa berbunyi sebelum mulai, tidur berbunyi saat bangun', () => {
    const draft = draftWith({ timeMode: 'linked_event' });
    expect(pickEvent(draft, KULIAH, undefined)).toEqual({
      linkedEventId: 'e1',
      linkedAnchor: 'start',
      offsetMinutes: -10,
    });
    expect(pickEvent(draft, TIDUR, undefined)).toMatchObject({
      linkedAnchor: 'end',
      offsetMinutes: 0,
    });
  });

  it('pindah ke jadwal sejenis tidak mengubah jamnya; pindah dari atau ke tidur mengubahnya', () => {
    const draft = draftWith({ linkedEventId: 'e1', linkedAnchor: 'start', offsetMinutes: -30 });
    expect(pickEvent(draft, RAPAT, KULIAH)).toEqual({ linkedEventId: 'e2' });
    expect(pickEvent(draft, TIDUR, KULIAH)).toMatchObject({ linkedAnchor: 'end' });
  });

  it('nama yang sama dengan jadwal lamanya ikut dikosongkan, nama sendiri tetap', () => {
    expect(pickEvent(draftWith({ label: 'Kuliah' }), RAPAT, KULIAH)).toMatchObject({ label: '' });
    expect(pickEvent(draftWith({ label: 'Bangun!' }), RAPAT, KULIAH)).not.toHaveProperty('label');
  });

  it('satu-satunya jadwal langsung terpilih saat pindah ke "ikut jadwal"', () => {
    const draft = defaultDraft(settings);
    expect(pickMode(draft, 'linked_event', [KULIAH])).toMatchObject({
      timeMode: 'linked_event',
      linkedEventId: 'e1',
    });
    expect(pickMode(draft, 'linked_event', [KULIAH, RAPAT])).toEqual({ timeMode: 'linked_event' });
    expect(pickMode(draftWith({ linkedEventId: 'e2' }), 'linked_event', [KULIAH])).toEqual({
      timeMode: 'linked_event',
    });
  });

  it('pindah ke waktu sholat: pilihan yang tidak ada di sana kembali ke 10 menit sebelumnya', () => {
    expect(pickMode(draftWith({ offsetMinutes: -120 }), 'linked_prayer', [])).toEqual({
      timeMode: 'linked_prayer',
      offsetMinutes: -10,
    });
    expect(pickMode(draftWith({ offsetMinutes: -15 }), 'linked_prayer', [])).toEqual({
      timeMode: 'linked_prayer',
    });
  });

  it('dibuka dari sebuah jadwal: jadwal dan jamnya sudah terisi, namanya mengikuti', () => {
    const base = defaultDraft(settings);
    const open = (query: string) =>
      draftFromLink(new URLSearchParams(query), base, [KULIAH, TIDUR]);
    expect(open('event=e1&anchor=start&offset=-65')).toMatchObject({
      label: '',
      timeMode: 'linked_event',
      linkedEventId: 'e1',
      linkedAnchor: 'start',
      offsetMinutes: -65,
    });
    expect(open('event=e1&anchor=start&offset=999').offsetMinutes).toBe(-10);
    expect(open('event=e3')).toMatchObject({ linkedAnchor: 'end', offsetMinutes: 0 });
    expect(open('event=lain&offset=-65')).toBe(base);
  });

  it('kembali dari menambah jadwal pertama: langsung mengikuti jadwal itu', () => {
    const base = defaultDraft(settings);
    const back = new URLSearchParams('follow=event');
    expect(draftFromLink(back, base, [KULIAH])).toMatchObject({
      timeMode: 'linked_event',
      linkedEventId: 'e1',
      linkedAnchor: 'start',
      offsetMinutes: -10,
    });
    // Batal menambah: tetap di "Ikut jadwal", karena itu yang tadi dipilih.
    expect(draftFromLink(back, base, [])).toMatchObject({
      timeMode: 'linked_event',
      linkedEventId: null,
    });
  });
});
