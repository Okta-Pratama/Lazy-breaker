/** Ekspor CSV laporan tim (11-fitur-tim §5.4): UTF-8 + BOM, koma, jam desimal dan `jj:mm`. */
import type { TeamReport } from './report';

export function formatHoursDecimal(seconds: number): string {
  return (seconds / 3600).toFixed(2);
}

export function formatHhMm(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/** Satu sel CSV: escaping + pencegah injeksi formula. Dipakai juga ekspor Keuangan. */
export function csvCell(value: string | number): string {
  let text = String(value);
  // Cegah injeksi formula saat CSV dibuka di Excel/Sheets.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * `headers` (6 kolom) dari i18n: kelompok, jam aktif desimal, aktif, idle dibuang, idle dihitung,
 * jumlah sesi. BOM membuat Excel membaca UTF-8 (nama beraksen) dengan benar.
 */
export function teamReportToCsv(
  report: TeamReport,
  options: { headers: readonly string[]; labelOf: (key: string) => string; totalLabel: string },
): string {
  const line = (label: string, t: TeamReport['total']) => [
    label,
    formatHoursDecimal(t.activeSeconds),
    formatHhMm(t.activeSeconds),
    formatHhMm(t.idleDiscardedSeconds),
    formatHhMm(t.idleKeptSeconds),
    t.sessions,
  ];
  const rows = [
    options.headers,
    ...report.groups.map((g) => line(options.labelOf(g.key), g)),
    line(options.totalLabel, report.total),
  ];
  return `\uFEFF${rows.map((r) => r.map(csvCell).join(',')).join('\r\n')}`;
}
