import type { CardFilter } from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';

const DUE = ['overdue', 'today', 'week'] as const;
const PRIORITIES = [3, 2, 1] as const;

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'min-h-9 rounded-full border border-input px-3.5 text-xs font-medium transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active ? 'border-primary bg-accent text-accent-foreground' : 'hover:bg-secondary',
      )}
    >
      {children}
    </button>
  );
}

const toggle = <T,>(list: readonly T[] | undefined, value: T): T[] =>
  list?.includes(value) ? list.filter((v) => v !== value) : [...(list ?? []), value];

/** Filter label/prioritas/tenggat sebagai chip (aria-pressed). */
export function BoardFilters({
  labels,
  filter,
  onChange,
}: {
  labels: string[];
  filter: CardFilter;
  onChange: (filter: CardFilter) => void;
}) {
  const { t } = useTranslation();
  const active = Boolean(filter.labels?.length || filter.priorities?.length || filter.due);
  return (
    <div
      role="group"
      aria-label={t('focus.filter.title')}
      className="flex flex-wrap items-center gap-x-4 gap-y-2"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-muted-foreground">{t('focus.filter.due')}</span>
        {DUE.map((d) => (
          <Chip
            key={d}
            active={filter.due === d}
            onClick={() => onChange({ ...filter, due: filter.due === d ? undefined : d })}
          >
            {t(`focus.filter.${d}`)}
          </Chip>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-muted-foreground">{t('focus.filter.priority')}</span>
        {PRIORITIES.map((p) => (
          <Chip
            key={p}
            active={filter.priorities?.includes(p) ?? false}
            onClick={() => onChange({ ...filter, priorities: toggle(filter.priorities, p) })}
          >
            {t(`focus.card.priorities.${p}`)}
          </Chip>
        ))}
      </div>
      {labels.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">{t('focus.filter.labels')}</span>
          {labels.map((l) => (
            <Chip
              key={l}
              active={filter.labels?.includes(l) ?? false}
              onClick={() => onChange({ ...filter, labels: toggle(filter.labels, l) })}
            >
              {l}
            </Chip>
          ))}
        </div>
      ) : null}
      {active ? (
        <Button variant="ghost" size="sm" onClick={() => onChange({})}>
          {t('focus.filter.clear')}
        </Button>
      ) : null}
    </div>
  );
}
