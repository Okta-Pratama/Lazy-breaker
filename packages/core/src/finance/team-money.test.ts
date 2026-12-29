import { describe, expect, it } from 'vitest';
import { teamMoney, teamMoneyToCsv, type TeamMoneyEntry } from './team-money';

const projects = [
  { id: 'label', name: 'Label', budget: 5_000, deleted_at: null },
  { id: 'lama', name: 'Lama', budget: null, deleted_at: '2026-12-01T00:00:00Z' },
];
let n = 0;
const entry = (over: Partial<TeamMoneyEntry>): TeamMoneyEntry => ({
  id: String(++n),
  user_id: 'okta',
  project_id: 'label',
  kind: 'in',
  amount: 1_000,
  entry_date: '2026-12-20',
  note: null,
  created_at: '2026-12-20T00:00:00Z',
  deleted_at: null,
  ...over,
});

describe('teamMoney', () => {
  it('sisa seluruh tim dan tiap project; yang tanpa project masuk Umum', () => {
    const money = teamMoney(projects, [
      entry({ amount: 4_000 }),
      entry({ kind: 'out', amount: 1_500 }),
      entry({ project_id: null, amount: 700 }),
      // Projectnya sudah dihapus: uangnya tidak ikut hilang.
      entry({ project_id: 'lama', kind: 'out', amount: 200 }),
      entry({ amount: 99_999, deleted_at: '2026-12-21T00:00:00Z' }),
    ]);
    expect(money.total).toEqual({ in: 4_700, out: 1_700, left: 3_000 });
    expect(money.projects).toEqual([
      { project: projects[0], in: 4_000, out: 1_500, left: 2_500, over: 0 },
    ]);
    expect(money.general).toEqual({ in: 700, out: 200, left: 500 });
  });

  it('pengeluaran di atas anggaran disebut lebihnya', () => {
    const money = teamMoney(projects, [entry({ kind: 'out', amount: 6_200 })]);
    expect(money.projects[0]).toMatchObject({ left: -6_200, over: 1_200 });
  });

  it('catatan terbaru di atas, menurut tanggalnya lalu waktu dicatat', () => {
    const money = teamMoney(projects, [
      entry({ id: 'a', entry_date: '2026-12-01' }),
      entry({ id: 'b', entry_date: '2026-12-05', created_at: '2026-12-05T01:00:00Z' }),
      entry({ id: 'c', entry_date: '2026-12-05', created_at: '2026-12-05T02:00:00Z' }),
    ]);
    expect(money.entries.map((e) => e.id)).toEqual(['c', 'b', 'a']);
  });
});

describe('teamMoneyToCsv', () => {
  it('uang masuk dan keluar di kolom sendiri, dan teks berbahaya tidak menjadi rumus', () => {
    const csv = teamMoneyToCsv(
      [entry({ note: '=1+1' }), entry({ kind: 'out', amount: 250, project_id: null })],
      {
        headers: ['Tanggal', 'Project', 'Keterangan', 'Masuk', 'Keluar', 'Dicatat'],
        projectName: (id) => id ?? 'Umum',
        memberName: () => 'Okta',
      },
    );
    const lines = csv.replace('\uFEFF', '').split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain('1000,,Okta');
    expect(lines[1]).not.toContain(',=1+1');
    expect(lines[2]).toBe('2026-12-20,Umum,,,250,Okta');
  });
});
