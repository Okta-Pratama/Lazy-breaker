import { goalPace } from '@lazy-breaker/core';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Gauge } from '@/shared/Ruler';
import { formatDay, formatRupiah } from '../lib/format';
import type { FinanceGoal } from '../lib/use-finance';

/** Satu target: terkumpul berapa, kurang berapa, dan kira-kira berapa per bulan. */
export function GoalGauge({
  goal: { goal, saved },
  today,
  label,
  children,
}: {
  goal: FinanceGoal;
  today: string;
  label: ReactNode;
  children?: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const pace = goalPace({ target: goal.target_amount, saved, today, dueDate: goal.due_date });
  const date = goal.due_date ? formatDay(goal.due_date, i18n.language, today) : '';
  const left = formatRupiah(pace.left);
  return (
    <Gauge
      label={label}
      text={t('finance.goals.progress', {
        saved: formatRupiah(saved),
        target: formatRupiah(goal.target_amount),
      })}
      value={Math.max(0, saved)}
      limit={Math.max(goal.target_amount, saved)}
    >
      <p>
        {pace.left === 0
          ? t('finance.goals.reached')
          : pace.late
            ? t('finance.goals.late', { left, date })
            : pace.perMonth === null
              ? t('finance.goals.left', { left })
              : t('finance.goals.pace', { left, date, perMonth: formatRupiah(pace.perMonth) })}
      </p>
      {children}
    </Gauge>
  );
}
