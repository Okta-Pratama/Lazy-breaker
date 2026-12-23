import {
  formatHhMm,
  reportRange,
  teamReport,
  teamReportToCsv,
  type DayRange,
  type ReportGroupBy,
  type ReportRangeKind,
  type RowOf,
} from '@lazy-breaker/core';
import { Button, TextField } from '@lazy-breaker/ui';
import { Download } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/use-platform';
import { SelectField } from '@/shared/SelectField';

type Session = RowOf<'activity_sessions'>;
type RangeChoice = ReportRangeKind | 'custom';

const GROUPS: ReportGroupBy[] = ['member', 'card', 'day'];
const RANGES: RangeChoice[] = ['today', 'week', 'month', 'custom'];

/**
 * Laporan jam ruang (11-fitur-tim §5.4). `sessions` sudah disaring RLS; Editor tetap dibatasi ke
 * miliknya (`onlyUserId`) agar sesi lama yang mungkin tersisa di perangkat tidak ikut tampil.
 */
export function TeamReportSection({
  spaceName,
  sessions,
  timeZone,
  onlyUserId,
  nameOf,
  exportNameOf,
  cardTitleOf,
}: {
  spaceName: string;
  sessions: Session[];
  timeZone: string;
  onlyUserId?: string;
  nameOf: (userId: string) => string;
  /** Nama asli untuk CSV (layar memakai "Kamu" untuk diri sendiri). */
  exportNameOf: (userId: string) => string;
  cardTitleOf: (cardId: string | null) => string | null;
}) {
  const { t, i18n } = useTranslation();
  const platform = usePlatform();
  const [rangeKind, setRangeKind] = useState<RangeChoice>('week');
  const [groupBy, setGroupBy] = useState<ReportGroupBy>('member');
  // Sesi yang masih berjalan ikut dihitung sampai "sekarang"; diperbarui tiap menit.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const preset = reportRange(rangeKind === 'custom' ? 'week' : rangeKind, now, timeZone);
  const [custom, setCustom] = useState<DayRange>(preset);
  const range = rangeKind === 'custom' ? custom : preset;

  const report = useMemo(
    () =>
      teamReport(sessions, {
        range,
        timeZone,
        now,
        groupBy,
        ...(onlyUserId ? { onlyUserId } : {}),
      }),
    [sessions, range, timeZone, now, groupBy, onlyUserId],
  );

  const dayFormat = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  const labelOf = (key: string): string => {
    if (groupBy === 'member') return nameOf(key);
    if (groupBy === 'card') return cardTitleOf(key || null) ?? t('spaces.tracking.noCard');
    return dayFormat.format(new Date(`${key}T00:00:00Z`));
  };

  const exportCsv = () => {
    const csv = teamReportToCsv(report, {
      headers: [
        t(`spaces.tracking.group.${groupBy}`),
        t('spaces.tracking.csv.hours'),
        t('spaces.tracking.col.active'),
        t('spaces.tracking.col.idleDiscarded'),
        t('spaces.tracking.col.idleKept'),
        t('spaces.tracking.col.sessions'),
      ],
      labelOf: (key) =>
        groupBy === 'day' ? key : groupBy === 'member' ? exportNameOf(key) : labelOf(key),
      totalLabel: t('spaces.tracking.total'),
    });
    const safeName = spaceName.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
    void platform.fileExport.save({
      name: `laporan-${safeName || 'ruang'}-${range.from}_${range.to}.csv`,
      mimeType: 'text/csv',
      data: new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <SelectField
          label={t('spaces.tracking.range')}
          value={rangeKind}
          onChange={(v) => setRangeKind(v as RangeChoice)}
        >
          {RANGES.map((r) => (
            <option key={r} value={r}>
              {t(`spaces.tracking.ranges.${r}`)}
            </option>
          ))}
        </SelectField>
        {rangeKind === 'custom' ? (
          <>
            <TextField
              type="date"
              label={t('spaces.tracking.from')}
              value={custom.from}
              max={custom.to}
              onChange={(e) => e.target.value && setCustom({ ...custom, from: e.target.value })}
            />
            <TextField
              type="date"
              label={t('spaces.tracking.to')}
              value={custom.to}
              min={custom.from}
              onChange={(e) => e.target.value && setCustom({ ...custom, to: e.target.value })}
            />
          </>
        ) : null}
        <SelectField
          label={t('spaces.tracking.groupBy')}
          value={groupBy}
          onChange={(v) => setGroupBy(v as ReportGroupBy)}
        >
          {GROUPS.map((g) => (
            <option key={g} value={g}>
              {t(`spaces.tracking.group.${g}`)}
            </option>
          ))}
        </SelectField>
        <Button variant="secondary" onClick={exportCsv} disabled={report.groups.length === 0}>
          <Download aria-hidden="true" strokeWidth={1.75} />
          {t('spaces.tracking.export')}
        </Button>
      </div>
      {onlyUserId ? (
        <p role="note" className="text-xs text-muted-foreground">
          {t('spaces.tracking.ownOnly')}
        </p>
      ) : null}
      {report.groups.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('spaces.tracking.empty')}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">{t('spaces.tracking.reportTitle')}</caption>
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="py-2 pr-3 font-medium">
                  {t(`spaces.tracking.group.${groupBy}`)}
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">
                  {t('spaces.tracking.col.active')}
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">
                  {t('spaces.tracking.col.idleDiscarded')}
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">
                  {t('spaces.tracking.col.idleKept')}
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  {t('spaces.tracking.col.sessions')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {report.groups.map((g) => (
                <tr key={g.key}>
                  <th scope="row" className="py-2 pr-3 text-left font-normal">
                    {labelOf(g.key)}
                  </th>
                  <td className="py-2 pr-3 text-right font-mono tabular-nums">
                    {formatHhMm(g.activeSeconds)}
                  </td>
                  <td className="py-2 pr-3 text-right font-mono tabular-nums">
                    {formatHhMm(g.idleDiscardedSeconds)}
                  </td>
                  <td className="py-2 pr-3 text-right font-mono tabular-nums">
                    {formatHhMm(g.idleKeptSeconds)}
                  </td>
                  <td className="py-2 text-right tabular-nums">{g.sessions}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t font-semibold">
              <tr>
                <th scope="row" className="py-2 pr-3 text-left">
                  {t('spaces.tracking.total')}
                </th>
                <td className="py-2 pr-3 text-right font-mono tabular-nums">
                  {formatHhMm(report.total.activeSeconds)}
                </td>
                <td className="py-2 pr-3 text-right font-mono tabular-nums">
                  {formatHhMm(report.total.idleDiscardedSeconds)}
                </td>
                <td className="py-2 pr-3 text-right font-mono tabular-nums">
                  {formatHhMm(report.total.idleKeptSeconds)}
                </td>
                <td className="py-2 text-right tabular-nums">{report.total.sessions}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
