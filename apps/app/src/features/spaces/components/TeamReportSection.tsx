import {
  reportRange,
  teamReport,
  teamReportToCsv,
  type DayRange,
  type ReportGroupBy,
  type ReportRangeKind,
  type RowOf,
  type TeamReport,
} from '@lazy-breaker/core';
import { Button, ListRow, Section, TextField } from '@lazy-breaker/ui';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/use-platform';
import { formatMinutes } from '@/shared/format-minutes';
import { SelectField } from '@/shared/SelectField';
import { useMinute } from '../lib/use-status-text';
import { Share } from './TeamPanel';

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
  const now = useMinute();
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
  const most = Math.max(1, ...report.groups.map((g) => g.activeSeconds));

  const dayFormat = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  const labelOf = (key: string): string => {
    if (groupBy === 'member') return nameOf(key);
    if (groupBy === 'card') return cardTitleOf(key || null) ?? t('spaces.tracking.noCard');
    return dayFormat.format(new Date(`${key}T00:00:00Z`));
  };
  const details = (g: TeamReport['total']) =>
    [
      t('spaces.tracking.entries', { count: g.sessions }),
      g.idleDiscardedSeconds >= 30
        ? t('spaces.tracking.idleOut', { time: formatMinutes(g.idleDiscardedSeconds / 60, t) })
        : null,
      g.idleKeptSeconds >= 30
        ? t('spaces.tracking.idleIn', { time: formatMinutes(g.idleKeptSeconds / 60, t) })
        : null,
    ]
      .filter(Boolean)
      .join(', ');

  const exportCsv = () => {
    const csv = teamReportToCsv(report, {
      headers: [
        t(`spaces.tracking.csv.${groupBy}`),
        t('spaces.tracking.csv.hours'),
        t('spaces.tracking.csv.active'),
        t('spaces.tracking.csv.idleDiscarded'),
        t('spaces.tracking.csv.idleKept'),
        t('spaces.tracking.csv.sessions'),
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
    <Section
      id="report-title"
      title={t('spaces.tracking.reportTitle')}
      action={
        report.groups.length > 0 ? (
          <Button variant="link" size="link" onClick={exportCsv}>
            {t('spaces.tracking.export')}
          </Button>
        ) : null
      }
    >
      {onlyUserId ? (
        <p className="mb-4 text-sm text-muted-foreground">{t('spaces.tracking.ownOnly')}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <SelectField
          hideLabel
          label={t('spaces.tracking.range')}
          value={rangeKind}
          onChange={(v) => setRangeKind(RANGES.find((r) => r === v) ?? 'week')}
        >
          {RANGES.map((r) => (
            <option key={r} value={r}>
              {t(`spaces.tracking.ranges.${r}`)}
            </option>
          ))}
        </SelectField>
        <SelectField
          hideLabel
          label={t('spaces.tracking.groupBy')}
          value={groupBy}
          onChange={(v) => setGroupBy(GROUPS.find((g) => g === v) ?? 'member')}
        >
          {GROUPS.map((g) => (
            <option key={g} value={g}>
              {t(`spaces.tracking.group.${g}`)}
            </option>
          ))}
        </SelectField>
      </div>
      {rangeKind === 'custom' ? (
        <div className="mt-4 grid max-w-sm grid-cols-2 gap-4 max-[359px]:grid-cols-1">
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
        </div>
      ) : null}
      {report.groups.length === 0 ? (
        <p className="py-6 text-sm text-muted-foreground">{t('spaces.tracking.empty')}</p>
      ) : (
        <>
          <p className="mt-6 text-2xl font-semibold tracking-tight tabular-nums">
            {formatMinutes(report.total.activeSeconds / 60, t)}
          </p>
          <p className="mt-1 text-sm text-muted-foreground tabular-nums">{details(report.total)}</p>
          <ul className="mt-4 divide-y border-t">
            {report.groups.map((g) => (
              <ListRow
                key={g.key}
                column
                title={<span className="wrap-break-word">{labelOf(g.key)}</span>}
                note={details(g)}
                trailing={formatMinutes(g.activeSeconds / 60, t)}
              >
                {report.groups.length > 1 ? <Share value={g.activeSeconds / most} /> : null}
              </ListRow>
            ))}
          </ul>
        </>
      )}
    </Section>
  );
}
