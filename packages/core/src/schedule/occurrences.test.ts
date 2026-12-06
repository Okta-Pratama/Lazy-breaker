import { describe, expect, it } from 'vitest';
import { expandOccurrences } from './occurrences';
import { at, defined, makeEvent, makeException, wib } from './test-helpers';

const iso = (d: Date) => d.toISOString();

describe('expandOccurrences', () => {
  it('event sekali: satu kejadian dengan jam lokal → UTC', () => {
    const ev = makeEvent({ start_date: '2026-12-10', start_time: '13:00', duration_minutes: 90 });
    const occ = expandOccurrences([ev], [], { start: wib('2026-12-01'), end: wib('2026-12-31') });
    expect(occ).toHaveLength(1);
    expect(occ[0]).toMatchObject({
      key: `${ev.id}:2026-12-10`,
      eventId: ev.id,
      kind: 'once',
      date: '2026-12-10',
      priority: 2,
    });
    expect(iso(at(occ, 0).start)).toBe('2026-12-10T06:00:00.000Z');
    expect(iso(at(occ, 0).end)).toBe('2026-12-10T07:30:00.000Z');
  });

  it('rutin mingguan Senin–Rabu dalam rentang, urut berdasarkan mulai', () => {
    const ev = makeEvent({
      kind: 'routine',
      start_date: '2026-12-07',
      rrule: 'FREQ=WEEKLY;BYDAY=MO,TU,WE',
    });
    const occ = expandOccurrences([ev], [], { start: wib('2026-12-07'), end: wib('2026-12-14') });
    expect(occ.map((o) => o.date)).toEqual(['2026-12-07', '2026-12-08', '2026-12-09']);
  });

  it('menerima awalan "RRULE:" dan menghormati until_date (inklusif)', () => {
    const ev = makeEvent({
      kind: 'routine',
      start_date: '2026-12-01',
      rrule: 'RRULE:FREQ=DAILY',
      until_date: '2026-12-03',
    });
    const occ = expandOccurrences([ev], [], { start: wib('2026-11-01'), end: wib('2027-01-01') });
    expect(occ.map((o) => o.date)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
  });

  it('INTERVAL=3 minggu dengan start_date di masa lalu mulai dari kejadian yang benar', () => {
    // Sabtu 3 Okt 2026 → 24 Okt → 14 Nov → 5 Des → 26 Des
    const ev = makeEvent({
      kind: 'recurring',
      start_date: '2026-10-03',
      rrule: 'FREQ=WEEKLY;INTERVAL=3;BYDAY=SA',
    });
    const occ = expandOccurrences([ev], [], { start: wib('2026-12-01'), end: wib('2027-01-01') });
    expect(occ.map((o) => o.date)).toEqual(['2026-12-05', '2026-12-26']);
  });

  it('BYMONTHDAY=31 hanya di bulan yang punya tanggal 31', () => {
    const ev = makeEvent({
      kind: 'recurring',
      start_date: '2027-01-31',
      rrule: 'FREQ=MONTHLY;BYMONTHDAY=31',
    });
    const occ = expandOccurrences([ev], [], { start: wib('2027-01-01'), end: wib('2027-06-01') });
    expect(occ.map((o) => o.date)).toEqual(['2027-01-31', '2027-03-31', '2027-05-31']);
  });

  it('29 Februari tahunan hanya muncul di tahun kabisat', () => {
    const ev = makeEvent({ kind: 'recurring', start_date: '2028-02-29', rrule: 'FREQ=YEARLY' });
    const occ = expandOccurrences([ev], [], { start: wib('2028-01-01'), end: wib('2033-01-01') });
    expect(occ.map((o) => o.date)).toEqual(['2028-02-29', '2032-02-29']);
  });

  it('tidur melewati tengah malam: dimiliki tanggal mulai, terlihat dari rentang hari berikutnya', () => {
    const sleep = makeEvent({
      kind: 'sleep',
      start_date: '2026-12-01',
      start_time: '22:30',
      duration_minutes: 420,
      rrule: 'FREQ=DAILY',
    });
    // Rentang hari lokal 7 Des mulai 04:00 (batas hari lokal): tidur 6 Des 22:30–7 Des 05:30 ikut.
    const occ = expandOccurrences([sleep], [], {
      start: wib('2026-12-07', '04:00'),
      end: wib('2026-12-08', '04:00'),
    });
    expect(occ.map((o) => o.date)).toEqual(['2026-12-06', '2026-12-07']);
    expect(iso(at(occ, 0).end)).toBe(iso(wib('2026-12-07', '05:30')));
  });

  it('pengecualian skip dan reschedule', () => {
    const ev = makeEvent({
      kind: 'routine',
      start_date: '2026-12-07',
      rrule: 'FREQ=DAILY;COUNT=3',
    });
    const ex = [
      makeException({ event_id: ev.id, occurrence_date: '2026-12-08' }),
      makeException({
        event_id: ev.id,
        occurrence_date: '2026-12-09',
        action: 'reschedule',
        new_start_time: '10:15',
        new_duration_minutes: 20,
      }),
    ];
    const occ = expandOccurrences([ev], ex, { start: wib('2026-12-01'), end: wib('2026-12-31') });
    expect(occ.map((o) => o.date)).toEqual(['2026-12-07', '2026-12-09']);
    expect(occ[1]).toMatchObject({ rescheduled: true });
    expect(iso(at(occ, 1).start)).toBe(iso(wib('2026-12-09', '10:15')));
    expect(iso(at(occ, 1).end)).toBe(iso(wib('2026-12-09', '10:35')));
  });

  it('pengecualian yang dihapus (soft delete) diabaikan', () => {
    const ev = makeEvent({
      kind: 'routine',
      start_date: '2026-12-07',
      rrule: 'FREQ=DAILY;COUNT=2',
    });
    const ex = [
      makeException({
        event_id: ev.id,
        occurrence_date: '2026-12-08',
        deleted_at: '2026-12-01T00:00:00Z',
      }),
    ];
    expect(
      expandOccurrences([ev], ex, { start: wib('2026-12-01'), end: wib('2026-12-31') }),
    ).toHaveLength(2);
  });

  it('event nonaktif atau terhapus tidak muncul', () => {
    const occ = expandOccurrences(
      [makeEvent({ is_active: false }), makeEvent({ deleted_at: '2026-12-01T00:00:00Z' })],
      [],
      { start: wib('2026-12-01'), end: wib('2026-12-31') },
    );
    expect(occ).toEqual([]);
  });

  it('event sepanjang hari: dari tengah malam lokal sampai tengah malam berikutnya', () => {
    const ev = makeEvent({ all_day: true, start_time: null, start_date: '2026-12-10' });
    const [o] = expandOccurrences([ev], [], { start: wib('2026-12-10'), end: wib('2026-12-11') });
    expect(o).toMatchObject({ allDay: true });
    expect(iso(defined(o).start)).toBe(iso(wib('2026-12-10')));
    expect(iso(defined(o).end)).toBe(iso(wib('2026-12-11')));
  });

  it('zona event dipakai, bukan zona perangkat (pindah WIB → WITA)', () => {
    const ev = makeEvent({
      timezone: 'Asia/Makassar',
      start_date: '2026-12-10',
      start_time: '08:00',
    });
    const [o] = expandOccurrences([ev], [], { start: wib('2026-12-01'), end: wib('2026-12-31') });
    expect(iso(defined(o).start)).toBe('2026-12-10T00:00:00.000Z');
    expect(defined(o).timeZone).toBe('Asia/Makassar');
  });

  describe('langkah Rangkaian Rutinitas', () => {
    const kuliah = makeEvent({
      kind: 'routine',
      title: 'Kuliah',
      start_date: '2026-12-07',
      rrule: 'FREQ=WEEKLY;BYDAY=MO,WE',
      priority: 3,
    });
    const mandi = makeEvent({
      kind: 'step',
      title: 'Mandi',
      start_date: '2026-12-07',
      start_time: null,
      duration_minutes: 15,
      anchor_event_id: kuliah.id,
      anchor_offset_minutes: -65,
      chain_order: 0,
    });

    it('diekspansi dari kejadian anchor dengan offset negatif', () => {
      const occ = expandOccurrences([kuliah, mandi], [], {
        start: wib('2026-12-07'),
        end: wib('2026-12-10'),
      });
      const steps = occ.filter((o) => o.kind === 'step');
      expect(steps.map((o) => o.date)).toEqual(['2026-12-07', '2026-12-09']);
      expect(iso(at(steps, 0).start)).toBe(iso(wib('2026-12-07', '06:55')));
      expect(iso(at(steps, 0).end)).toBe(iso(wib('2026-12-07', '07:10')));
      expect(steps[0]).toMatchObject({ anchorEventId: kuliah.id, key: `${mandi.id}:2026-12-07` });
    });

    it('anchor di-skip → langkahnya ikut hilang; anchor digeser → langkah ikut bergeser', () => {
      const ex = [
        makeException({ event_id: kuliah.id, occurrence_date: '2026-12-07' }),
        makeException({
          event_id: kuliah.id,
          occurrence_date: '2026-12-09',
          action: 'reschedule',
          new_start_time: '10:00',
        }),
      ];
      const steps = expandOccurrences([kuliah, mandi], ex, {
        start: wib('2026-12-07'),
        end: wib('2026-12-10'),
      }).filter((o) => o.kind === 'step');
      expect(steps).toHaveLength(1);
      expect(iso(at(steps, 0).start)).toBe(iso(wib('2026-12-09', '08:55')));
    });

    it('langkah tetap muncul walau anchor-nya di luar rentang (anchor tepat sesudah batas)', () => {
      const steps = expandOccurrences([kuliah, mandi], [], {
        start: wib('2026-12-07', '06:00'),
        end: wib('2026-12-07', '07:30'),
      });
      expect(steps.map((o) => o.kind)).toEqual(['step']);
    });

    it('langkah tanpa anchor aktif tidak muncul; skip pada langkah sendiri dihormati', () => {
      const orphan = makeEvent({ kind: 'step', anchor_event_id: null, anchor_offset_minutes: -10 });
      const ex = [makeException({ event_id: mandi.id, occurrence_date: '2026-12-07' })];
      const occ = expandOccurrences([kuliah, mandi, orphan], ex, {
        start: wib('2026-12-07'),
        end: wib('2026-12-08'),
      });
      expect(occ.map((o) => o.kind)).toEqual(['routine']);
    });
  });
});
