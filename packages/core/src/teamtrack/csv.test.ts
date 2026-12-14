import { describe, expect, it } from 'vitest';
import { formatHoursDecimal, formatHhMm, teamReportToCsv } from './csv';

describe('format jam', () => {
  it('desimal dua angka dengan titik, jj:mm dibulatkan ke menit', () => {
    expect(formatHoursDecimal(5400)).toBe('1.50');
    expect(formatHoursDecimal(0)).toBe('0.00');
    expect(formatHhMm(5400)).toBe('01:30');
    expect(formatHhMm(89)).toBe('00:01');
    expect(formatHhMm(36_000 * 10)).toBe('100:00');
  });
});

describe('teamReportToCsv', () => {
  it('BOM UTF-8, header dari i18n, label dari pemetaan, baris total, escaping', () => {
    const csv = teamReportToCsv(
      {
        groups: [
          {
            key: 'a',
            activeSeconds: 5400,
            idleDiscardedSeconds: 600,
            idleKeptSeconds: 300,
            sessions: 2,
          },
          { key: 'b', activeSeconds: 60, idleDiscardedSeconds: 0, idleKeptSeconds: 0, sessions: 1 },
        ],
        total: {
          activeSeconds: 5460,
          idleDiscardedSeconds: 600,
          idleKeptSeconds: 300,
          sessions: 3,
        },
      },
      {
        headers: [
          'Anggota',
          'Jam aktif',
          'Aktif (jj:mm)',
          'Idle dibuang (jj:mm)',
          'Idle dihitung (jj:mm)',
          'Sesi',
        ],
        labelOf: (key) => (key === 'a' ? 'Okta, "A"' : '=B'),
        totalLabel: 'Total',
      },
    );
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv.slice(1).split('\r\n')).toEqual([
      'Anggota,Jam aktif,Aktif (jj:mm),Idle dibuang (jj:mm),Idle dihitung (jj:mm),Sesi',
      '"Okta, ""A""",1.50,01:30,00:10,00:05,2',
      "'=B,0.02,00:01,00:00,00:00,1",
      'Total,1.52,01:31,00:10,00:05,3',
    ]);
  });
});
