import type { RowOf } from '../schemas';
import { csvCell } from '../teamtrack/csv';

/** Keuangan tim (About #251): hanya menjumlah catatan, terpisah dari keuangan pribadi. */
export type TeamMoneyEntry = Pick<
  RowOf<'space_money'>,
  | 'id'
  | 'user_id'
  | 'project_id'
  | 'kind'
  | 'amount'
  | 'entry_date'
  | 'note'
  | 'created_at'
  | 'deleted_at'
>;
export type TeamProject = Pick<RowOf<'space_projects'>, 'id' | 'name' | 'budget' | 'deleted_at'>;

export interface MoneySum {
  in: number;
  out: number;
  left: number;
}

export interface ProjectMoney<P> extends MoneySum {
  project: P;
  /** Rupiah di atas anggaran; 0 bila masih cukup atau tanpa anggaran. */
  over: number;
}

export interface TeamMoney<P, E> {
  total: MoneySum;
  projects: ProjectMoney<P>[];
  /** Yang bukan milik project tertentu. */
  general: MoneySum;
  /** Catatan yang masih ada, terbaru di atas. */
  entries: E[];
}

const sumOf = (entries: readonly TeamMoneyEntry[]): MoneySum => {
  const total = (kind: 'in' | 'out') =>
    entries.reduce((sum, e) => (e.kind === kind ? sum + e.amount : sum), 0);
  const [income, out] = [total('in'), total('out')];
  return { in: income, out, left: income - out };
};

/** Project catatan ini, atau `null` (Umum) bila tidak ada atau projectnya sudah dihapus. */
export function entryProjectId(
  entry: Pick<TeamMoneyEntry, 'project_id'>,
  projects: readonly TeamProject[],
): string | null {
  const alive = projects.some((p) => p.id === entry.project_id && p.deleted_at === null);
  return alive ? entry.project_id : null;
}

export function teamMoney<P extends TeamProject, E extends TeamMoneyEntry>(
  projects: readonly P[],
  rows: readonly E[],
): TeamMoney<P, E> {
  const entries = rows
    .filter((e) => e.deleted_at === null)
    .sort(
      (a, b) =>
        b.entry_date.localeCompare(a.entry_date) || b.created_at.localeCompare(a.created_at),
    );
  const of = (id: string | null) => entries.filter((e) => entryProjectId(e, projects) === id);
  return {
    total: sumOf(entries),
    projects: projects
      .filter((p) => p.deleted_at === null)
      .map((project) => {
        const sum = sumOf(of(project.id));
        const over = project.budget === null ? 0 : Math.max(0, sum.out - project.budget);
        return { project, ...sum, over };
      }),
    general: sumOf(of(null)),
    entries,
  };
}

/** CSV catatan uang tim (UTF-8 + BOM), urut seperti yang diberikan. */
export function teamMoneyToCsv(
  entries: readonly TeamMoneyEntry[],
  options: {
    headers: readonly string[];
    projectName: (id: string | null) => string;
    memberName: (userId: string) => string;
  },
): string {
  const rows = entries.map((e) => [
    e.entry_date,
    options.projectName(e.project_id),
    e.note ?? '',
    e.kind === 'in' ? e.amount : '',
    e.kind === 'out' ? e.amount : '',
    options.memberName(e.user_id),
  ]);
  return `\uFEFF${[options.headers, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n')}`;
}
