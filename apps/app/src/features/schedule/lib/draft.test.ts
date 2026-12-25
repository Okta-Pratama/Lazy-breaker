import { describe, expect, it } from 'vitest';
import {
  changedFields,
  chooseRepeat,
  draftToFields,
  endTimeOf,
  minutesBetween,
  moveStart,
  newDraft,
  newSleepDraft,
  repeatChoice,
} from './draft';

// Senin, 28 Desember.
const draft = { ...newDraft({ day: '2026-12-28', time: '10:00' }, [10]), title: 'Rapat' };
const kindOf = (d: typeof draft) => draftToFields(d, 'Asia/Jakarta').kind;

describe('satu formulir untuk semua jadwal', () => {
  it('jenisnya mengikuti pengulangan', () => {
    expect(kindOf(draft)).toBe('once');
    expect(kindOf(chooseRepeat(draft, 'weekly'))).toBe('routine');
    expect(kindOf(chooseRepeat(draft, 'daily'))).toBe('recurring');
    expect(kindOf(chooseRepeat(draft, 'other'))).toBe('recurring');
    expect(kindOf({ ...draft, customRule: 'FREQ=MONTHLY;BYSETPOS=1;BYDAY=MO' })).toBe('recurring');
    expect(kindOf(newSleepDraft({ title: 'Tidur', today: '2026-12-28' }))).toBe('sleep');
  });

  it('pilihan "Berulang" mengisi pola yang masuk akal dari tanggalnya', () => {
    expect(chooseRepeat(draft, 'weekly').repeat).toMatchObject({ interval: 1, days: ['MO'] });
    expect(chooseRepeat(draft, 'monthly').repeat).toMatchObject({ monthDay: 28 });
    const other = chooseRepeat(
      { ...draft, repeat: { freq: 'weekly', interval: 1, days: ['TU'] } },
      'other',
    );
    expect(other.repeat).toEqual({ freq: 'weekly', interval: 2, days: ['TU'] });
    expect(repeatChoice(other)).toBe('other');
    // Selangnya diturunkan jadi 1: isiannya tidak boleh tertutup di tengah mengetik.
    expect(repeatChoice({ ...other, repeat: { freq: 'weekly', interval: 1, days: ['TU'] } })).toBe(
      'other',
    );
    expect(repeatChoice({ ...draft, repeat: { freq: 'yearly', interval: 1 } })).toBe('other');
  });

  it('tidak lagi berulang: yang tersisa kejadian yang sedang dibuka', () => {
    const weekly = { ...chooseRepeat(draft, 'weekly'), untilDate: '2027-01-31' };
    expect(chooseRepeat(weekly, 'none', '2027-01-04')).toMatchObject({
      repeat: null,
      untilDate: null,
      startDate: '2027-01-04',
    });
  });

  it('tanggal diganti: hari yang ikut tanggal lama ikut pindah, pilihan sendiri tidak', () => {
    const weekly = chooseRepeat(draft, 'weekly');
    expect(moveStart(weekly, '2026-12-30').repeat).toMatchObject({ days: ['WE'] });
    const chosen = {
      ...weekly,
      repeat: { freq: 'weekly' as const, interval: 1, days: ['MO' as const, 'TH' as const] },
    };
    expect(moveStart(chosen, '2026-12-30').repeat).toMatchObject({ days: ['MO', 'TH'] });
    expect(moveStart(chooseRepeat(draft, 'monthly'), '2027-01-05').repeat).toMatchObject({
      monthDay: 5,
    });
  });

  it('jam selesai yang lebih awal dari jam mulai berarti besok', () => {
    expect(endTimeOf({ startTime: '22:00', durationMinutes: 480 })).toBe('06:00');
    expect(minutesBetween('22:00', '06:00')).toBe(480);
    expect(minutesBetween('08:00', '08:00')).toBe(1440);
  });
});

describe('yang diubah di formulir', () => {
  it('hanya kolom yang berbeda; jenis tidak ikut bila polanya sama', () => {
    expect(changedFields(draft, { ...draft, title: ' Rapat ' })).toEqual({});
    expect(changedFields(draft, { ...draft, startTime: '11:00' })).toEqual({ start_time: '11:00' });
    expect(changedFields(draft, chooseRepeat(draft, 'weekly'))).toEqual({
      kind: 'routine',
      rrule: 'FREQ=WEEKLY;BYDAY=MO',
    });
  });
});
