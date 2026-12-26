import { ListRow } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { formatMinutes } from '@/shared/format-minutes';
import type { QuotaRow } from '../lib/summary';

/** Dari mana jatah hari ini: jatah harian, yang menambah, lalu yang mengurangi (04 §2). */
export function AllowanceRows({ rows }: { rows: readonly QuotaRow[] }) {
  const { t } = useTranslation();
  const why = ({ reason, note }: QuotaRow) => {
    if (reason !== 'base' || typeof note?.multiplier !== 'number') return undefined;
    // Minggu pertama belum punya pembanding.
    if (typeof note.ratio !== 'number') return undefined;
    const change = note.multiplier > 1 ? 'baseUp' : note.multiplier < 1 ? 'baseDown' : 'baseSame';
    return t(`guard.why.${change}`, { percent: Math.round(note.ratio * 100) });
  };
  return (
    <ul className="divide-y border-t text-sm">
      {rows.map((row) => (
        <ListRow
          key={row.reason}
          column
          title={t(`guard.why.reasons.${row.reason}`, { defaultValue: row.reason })}
          note={why(row)}
          trailing={
            <span className="text-foreground">
              {row.delta > 0 && row.reason !== 'base' ? '+' : ''}
              {formatMinutes(row.delta, t)}
            </span>
          }
        />
      ))}
    </ul>
  );
}
