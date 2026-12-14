import type { FinancePocketRow, PeriodBalances } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';
import { formatRupiah } from '../lib/format';
import { pocketColor } from '../lib/colors';

/**
 * Bar alokasi periode ini: satu segmen per pos tingkat atas, lebar = jatah periode (termasuk
 * anak). Identitas tidak hanya lewat warna: legenda di bawah menyebut nama + nominal.
 */
export function AllocationBar({
  pockets,
  balances,
}: {
  pockets: readonly FinancePocketRow[];
  balances: PeriodBalances;
}) {
  const { t } = useTranslation();
  const top = pockets.filter((p) => p.parent_id === null);
  const planOf = (id: string): number => {
    const b = balances.pockets[id];
    if (!b) return 0;
    const children = pockets.filter((p) => p.parent_id === id);
    return (
      b.allocated +
      b.carried +
      b.transferIn -
      b.transferOut +
      children.reduce((s, c) => s + planOf(c.id), 0)
    );
  };
  const items = top.map((p, i) => ({
    pocket: p,
    plan: Math.max(0, planOf(p.id)),
    color: pocketColor(p.color, i),
  }));
  const total = items.reduce((s, x) => s + x.plan, 0);
  if (total <= 0) return null;
  return (
    <figure className="mt-4">
      <figcaption className="sr-only">{t('finance.home.allocationTitle')}</figcaption>
      <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
        {items
          .filter((x) => x.plan > 0)
          .map((x) => (
            <span
              key={x.pocket.id}
              className="h-full first:rounded-l-full last:rounded-r-full"
              style={{ width: `${(x.plan / total) * 100}%`, backgroundColor: x.color }}
            />
          ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
        {items.map((x) => (
          <li key={x.pocket.id} className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: x.color }}
            />
            <span className="text-muted-foreground">{x.pocket.name}</span>
            <span className="font-medium tabular-nums">{formatRupiah(x.plan)}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
