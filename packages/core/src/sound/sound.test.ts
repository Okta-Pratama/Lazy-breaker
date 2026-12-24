import { describe, expect, it } from 'vitest';
import type { Occurrence } from '../schedule';
import { guardSettingsSchema } from '../schemas';
import { buildSoundConfig, soundConfigSchema, soundModeFor, soundWindows } from '.';

const at = (time: string, day = '2026-12-25') => new Date(`${day}T${time}:00.000Z`);
const settings = (patch: object = {}) =>
  guardSettingsSchema.parse({ autoSilence: { enabled: true, ...patch } }).autoSilence;

function occ(patch: Partial<Occurrence> = {}): Occurrence {
  return {
    key: 'k',
    eventId: 'e1',
    kind: 'once',
    title: 'Kuliah',
    date: '2026-12-25',
    start: at('08:00'),
    end: at('10:00'),
    priority: 2,
    guardMode: 'none',
    category: 'kuliah',
    reminderOffsets: [],
    ...patch,
  };
}

describe('soundModeFor', () => {
  it('mati sampai pengguna menyalakannya', () => {
    expect(guardSettingsSchema.parse({}).autoSilence.enabled).toBe(false);
  });

  it('ikut kategori; kategori yang tidak dipilih dibiarkan', () => {
    expect(soundModeFor(occ(), settings())).toBe('silent');
    expect(soundModeFor(occ({ category: 'kerja' }), settings())).toBe('vibrate');
    expect(soundModeFor(occ({ category: 'olahraga' }), settings())).toBeNull();
  });

  it('pilihan satu jadwal mengalahkan kategorinya, dua arah', () => {
    const s = settings({ events: { e1: 'normal', e2: 'vibrate' } });
    expect(soundModeFor(occ(), s)).toBeNull();
    expect(soundModeFor(occ({ eventId: 'e2', category: 'pribadi' }), s)).toBe('vibrate');
  });

  it('jadwal sepanjang hari hanya senyap bila dipilih langsung', () => {
    expect(soundModeFor(occ({ allDay: true }), settings())).toBeNull();
    expect(soundModeFor(occ({ allDay: true }), settings({ events: { e1: 'silent' } }))).toBe(
      'silent',
    );
  });
});

describe('soundWindows', () => {
  const now = at('07:00');
  it('yang paling senyap menang saat jadwal bertumpuk, tanpa celah', () => {
    const list = [
      occ({ category: 'kerja', eventId: 'w', start: at('08:00'), end: at('12:00') }),
      occ({ start: at('09:00'), end: at('10:00') }),
    ];
    expect(soundWindows(list, settings(), now)).toEqual([
      { start: at('08:00'), end: at('09:00'), mode: 'vibrate' },
      { start: at('09:00'), end: at('10:00'), mode: 'silent' },
      { start: at('10:00'), end: at('12:00'), mode: 'vibrate' },
    ]);
  });

  it('jadwal berurutan dengan suara sama digabung, supaya HP tidak berbunyi sebentar', () => {
    const list = [occ(), occ({ eventId: 'e2', start: at('10:00'), end: at('11:00') })];
    expect(soundWindows(list, settings(), now)).toEqual([
      { start: at('08:00'), end: at('11:00'), mode: 'silent' },
    ]);
  });

  it('jam mulai tidak bergeser saat separuh gabungannya sudah lewat', () => {
    const list = [occ(), occ({ eventId: 'e2', start: at('10:00'), end: at('11:00') })];
    expect(soundWindows(list, settings(), at('10:30'))).toEqual([
      { start: at('08:00'), end: at('11:00'), mode: 'silent' },
    ]);
  });

  it('yang sudah lewat dibuang, yang sedang berjalan tetap dengan jam mulai aslinya', () => {
    const list = [occ({ start: at('05:00'), end: at('06:00') }), occ({ start: at('06:30') })];
    expect(soundWindows(list, settings(), now)).toEqual([
      { start: at('06:30'), end: at('10:00'), mode: 'silent' },
    ]);
  });
});

describe('buildSoundConfig', () => {
  it('kontrak ke Android valid; fitur mati = tanpa jam senyap', () => {
    const base = { now: at('07:00'), occurrences: [occ()] };
    const on = soundConfigSchema.parse(buildSoundConfig({ ...base, settings: settings() }));
    expect(on).toMatchObject({
      version: 1,
      allowStarredCalls: true,
      allowRepeatCallers: true,
      windows: [{ start: '2026-12-25T08:00:00.000Z', mode: 'silent' }],
    });
    expect(buildSoundConfig({ ...base, settings: settings({ enabled: false }) }).windows).toEqual(
      [],
    );
  });
});
