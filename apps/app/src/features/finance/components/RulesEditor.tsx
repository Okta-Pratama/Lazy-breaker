import type { FinanceGoalRow, FinancePocketRow } from '@lazy-breaker/core';
import { Button, cn, TextField } from '@lazy-breaker/ui';
import { Archive, ArrowDown, ArrowUp, ChevronDown, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { pocketColor } from '../lib/colors';
import { formatPercent, formatRupiah, parseRupiah } from '../lib/format';
import {
  checkDraft,
  draftFrom,
  newDraft,
  percentTotal,
  saveDraft,
  type PocketDraft,
} from '../lib/rules-draft';
import { CheckField, SelectField } from './Fields';

const ROLLOVER_LABEL: Record<PocketDraft['rollover'], string> = {
  carry: 'finance.rules.rolloverCarry',
  to_goal: 'finance.rules.rolloverGoal',
  reset: 'finance.rules.rolloverReset',
};

/** Atur aturan (12 §5): pos + aturan, prioritas, sub-pos, akhir periode, tanggal tagihan. */
export function RulesEditor({
  pockets,
  goals,
}: {
  pockets: readonly FinancePocketRow[];
  goals: readonly FinanceGoalRow[];
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const repo = useRepository('finance_pockets');
  const [drafts, setDrafts] = useState<PocketDraft[]>(() => draftFrom(pockets));
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const toggle = (key: string) =>
    setOpened((keys) => {
      const next = new Set(keys);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  const check = checkDraft(drafts);
  const live = drafts.filter((d) => !d.archived);
  const tops = live.filter((d) => d.parentKey === null);

  const patch = (key: string, change: Partial<PocketDraft>) =>
    setDrafts((list) => list.map((d) => (d.key === key ? { ...d, ...change } : d)));
  const move = (key: string, delta: -1 | 1) =>
    setDrafts((list) => {
      const item = list.find((d) => d.key === key);
      if (!item) return list;
      const siblings = list.filter((d) => !d.archived && d.parentKey === item.parentKey);
      const target = siblings[siblings.indexOf(item) + delta];
      if (!target) return list;
      const next = [...list];
      const a = next.indexOf(item);
      const b = next.indexOf(target);
      [next[a], next[b]] = [target, item];
      return next;
    });
  const archive = (key: string) =>
    setDrafts((list) =>
      list.map((d) => (d.key === key || d.parentKey === key ? { ...d, archived: true } : d)),
    );

  const save = async () => {
    setShowErrors(true);
    if (!check.ok || !repo) return;
    setBusy(true);
    try {
      await saveDraft(repo, drafts, pockets);
      void navigate('/finance');
    } finally {
      setBusy(false);
    }
  };

  const issueText = check.issues.map((issue) =>
    t(
      issue.code === 'percent_over' && issue.parentId === null
        ? 'finance.rules.issue.percent_over_top'
        : `finance.rules.issue.${issue.code}`,
      {
        total: issue.code === 'remainder_many' ? issue.total : formatPercent(issue.total),
        name: live.find((d) => d.key === issue.parentId)?.name ?? '',
      },
    ),
  );

  const renderPocket = (
    d: PocketDraft,
    index: number,
    siblings: PocketDraft[],
    colorIndex: number,
  ) => {
    const errors = showErrors ? (check.fields[d.key] ?? []) : [];
    const children = live.filter((c) => c.parentKey === d.key);
    // Kolom yang salah tidak boleh tersembunyi.
    const advanced = opened.has(d.key) || errors.includes('dueDay');
    return (
      <li
        key={d.key}
        className={cn('rounded-lg border bg-card p-4', d.parentKey && 'bg-background')}
      >
        <div className="flex items-center gap-2">
          {d.parentKey === null ? (
            <span
              aria-hidden="true"
              className="size-3 shrink-0 rounded-full"
              style={{ backgroundColor: pocketColor(d.color, colorIndex) }}
            />
          ) : null}
          <TextField
            label={t('finance.rules.name')}
            className="min-w-0 flex-1"
            maxLength={40}
            value={d.name}
            error={errors.includes('name') ? t('finance.rules.nameError') : null}
            onChange={(e) => patch(d.key, { name: e.target.value })}
          />
          <div className="flex shrink-0 gap-1 self-end">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={index === 0}
              aria-label={t('finance.rules.up', { name: d.name })}
              onClick={() => move(d.key, -1)}
            >
              <ArrowUp aria-hidden="true" strokeWidth={1.75} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={index === siblings.length - 1}
              aria-label={t('finance.rules.down', { name: d.name })}
              onClick={() => move(d.key, 1)}
            >
              <ArrowDown aria-hidden="true" strokeWidth={1.75} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t('finance.rules.archive', { name: d.name })}
              onClick={() => archive(d.key)}
            >
              <Archive aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </div>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <SelectField
            label={t('finance.rules.rule')}
            value={d.rule}
            onChange={(v) => patch(d.key, { rule: v as PocketDraft['rule'], valueText: '' })}
          >
            <option value="percent">{t('finance.rules.percent')}</option>
            <option value="fixed">{t('finance.rules.fixed')}</option>
            <option value="remainder">{t('finance.rules.remainder')}</option>
          </SelectField>
          {d.rule !== 'remainder' ? (
            <TextField
              label={
                d.rule === 'fixed' ? t('finance.rules.amount') : t('finance.rules.percentValue')
              }
              inputMode={d.rule === 'fixed' ? 'numeric' : 'decimal'}
              value={
                d.rule === 'fixed'
                  ? (() => {
                      const v = parseRupiah(d.valueText);
                      return v === null ? '' : formatRupiah(v);
                    })()
                  : d.valueText
              }
              error={errors.includes('value') ? t(`finance.rules.valueError.${d.rule}`) : null}
              onChange={(e) =>
                patch(d.key, {
                  valueText:
                    d.rule === 'fixed'
                      ? String(parseRupiah(e.target.value) ?? '')
                      : e.target.value.replace(/[^\d.,]/g, ''),
                })
              }
            />
          ) : (
            <p className="self-end pb-3 text-xs text-muted-foreground">
              {t('finance.rules.remainderHint')}
            </p>
          )}
          <button
            type="button"
            aria-expanded={advanced}
            onClick={() => toggle(d.key)}
            className="flex min-h-11 items-center gap-1.5 self-end rounded-md text-left text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronDown
              aria-hidden="true"
              className={cn('size-4 shrink-0', advanced && 'rotate-180')}
              strokeWidth={1.75}
            />
            {t('finance.rules.advanced', { rollover: t(ROLLOVER_LABEL[d.rollover]) })}
          </button>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3" hidden={!advanced}>
          <TextField
            label={t('finance.rules.dueDay')}
            hint={t('finance.rules.dueDayHint')}
            inputMode="numeric"
            value={d.dueDayText}
            error={errors.includes('dueDay') ? t('finance.rules.dueDayError') : null}
            onChange={(e) =>
              patch(d.key, { dueDayText: e.target.value.replace(/\D/g, '').slice(0, 2) })
            }
          />
          <SelectField
            label={t('finance.rules.rollover')}
            value={d.rollover}
            onChange={(v) => patch(d.key, { rollover: v as PocketDraft['rollover'] })}
          >
            <option value="carry">{t('finance.rules.rolloverCarry')}</option>
            <option value="to_goal" disabled={goals.length === 0}>
              {t('finance.rules.rolloverGoal')}
            </option>
            <option value="reset">{t('finance.rules.rolloverReset')}</option>
          </SelectField>
          {d.rollover === 'to_goal' ? (
            <SelectField
              label={t('finance.rules.goal')}
              value={d.goalId ?? ''}
              onChange={(v) => patch(d.key, { goalId: v || null })}
            >
              <option value="">—</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </SelectField>
          ) : null}
          <CheckField
            label={t('finance.rules.daily')}
            hint={t('finance.rules.dailyHint')}
            checked={d.isDaily}
            onChange={(v) => patch(d.key, { isDaily: v })}
          />
        </div>
        {d.parentKey === null ? (
          <div className="mt-3">
            {children.length > 0 ? (
              <>
                <p className="mb-2 text-xs text-muted-foreground">
                  {t('finance.rules.childTotal', {
                    total: formatPercent(percentTotal(drafts, d.key)),
                  })}
                </p>
                <ul className="flex flex-col gap-2 border-l-2 pl-3">
                  {children.map((c, i) => renderPocket(c, i, children, colorIndex))}
                </ul>
              </>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-2"
              onClick={() => setDrafts((list) => [...list, newDraft(d.key, list)])}
            >
              <Plus aria-hidden="true" strokeWidth={1.75} />
              {t('finance.rules.addChild', { name: d.name || t('finance.rules.thisPocket') })}
            </Button>
          </div>
        ) : null}
      </li>
    );
  };

  const total = percentTotal(drafts, null);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      noValidate
    >
      <p
        className={cn(
          'rounded-lg border bg-card p-4 text-sm',
          total === 10_000 || live.some((d) => d.parentKey === null && d.rule === 'remainder')
            ? 'bg-secondary'
            : 'border-warning text-warning',
        )}
        role="status"
      >
        {t('finance.rules.total', { total: formatPercent(total) })}
      </p>
      <ul className="mt-4 grid items-start gap-3 xl:grid-cols-2">
        {tops.map((d, i) => renderPocket(d, i, tops, i))}
      </ul>
      <Button
        type="button"
        variant="outline"
        className="mt-3"
        onClick={() => setDrafts((list) => [...list, newDraft(null, list)])}
      >
        <Plus aria-hidden="true" strokeWidth={1.75} />
        {t('finance.rules.add')}
      </Button>
      {showErrors && issueText.length > 0 ? (
        <ul role="alert" className="mt-4 list-disc pl-5 text-sm font-medium text-destructive">
          {issueText.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      ) : null}
      {showErrors && Object.keys(check.fields).length > 0 ? (
        <p role="alert" className="mt-4 text-sm font-medium text-destructive">
          {t('finance.rules.fieldErrors')}
        </p>
      ) : null}
      <div className="mt-6 flex gap-2">
        <Button type="submit" disabled={busy}>
          {t('finance.rules.save')}
        </Button>
        <Button type="button" variant="ghost" onClick={() => void navigate('/finance')}>
          {t('finance.cancel')}
        </Button>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{t('finance.rules.historyNote')}</p>
    </form>
  );
}
