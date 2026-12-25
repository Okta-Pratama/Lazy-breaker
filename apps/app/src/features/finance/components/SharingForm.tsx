import type { RuleIssue } from '@lazy-breaker/core';
import { Button, ChoiceDialog, cn, ConfirmDialog, ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useBlocker, useNavigate } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { Fold } from '@/shared/Fold';
import { SAVE_FORM_CLASS, SaveBar } from '@/shared/SaveBar';
import { useFocusError } from '@/shared/use-focus-error';
import { useUndoableAction } from '@/shared/use-undoable';
import { saveSharing } from '../lib/actions';
import { formatPercent, formatRupiah } from '../lib/format';
import { sortPockets } from '../lib/pockets';
import {
  balanceDrafts,
  checkDraft,
  draftFrom,
  newDraft,
  percentTotal,
  ruleValue,
  shareAmounts,
  splitChanged,
  type PocketDraft,
} from '../lib/rules-draft';
import type { FinanceState } from '../lib/use-finance';
import { PocketRuleSheet } from './PocketRuleSheet';

const FULL = 10_000;

/** Pembagian uang (12 §3): satu baris per pos dengan bagiannya; sisanya di lembar posnya. */
export function SharingForm({
  state,
  initialPocket,
  backTo,
}: {
  state: FinanceState;
  initialPocket: string | null;
  backTo: string;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const pockets = useRepository('finance_pockets');
  const incomes = useRepository('finance_incomes');
  const transfers = useRepository('finance_transfers');
  const undoable = useUndoableAction();
  const [initial] = useState(() =>
    draftFrom(sortPockets(state.rows.pockets.filter((p) => p.deleted_at === null))),
  );
  const [drafts, setDrafts] = useState(initial);
  const [opened, setOpened] = useState(initialPocket);
  const [open, setOpen] = useState(initialPocket !== null);
  const [touched, setTouched] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const form = useFocusError(errors);

  const dirty = JSON.stringify(drafts) !== JSON.stringify(initial);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !saving && currentLocation.pathname !== nextLocation.pathname,
  );

  const live = drafts.filter((d) => !d.archived);
  const tops = live.filter((d) => d.parentKey === null);
  const archived = drafts.filter((d) => d.archived && d.id !== null);
  const childrenOf = (key: string) => live.filter((d) => d.parentKey === key);
  const nameOf = (key: string | null) => drafts.find((d) => d.key === key)?.name ?? '';
  const check = checkDraft(drafts);
  const basis = exampleIncome(state);
  const amounts = basis === null ? null : shareAmounts(drafts, basis);

  const patch = (key: string, change: Partial<PocketDraft>) => {
    if ('valueText' in change || 'rule' in change) setTouched(key);
    setDrafts((list) => list.map((d) => (d.key === key ? { ...d, ...change } : d)));
  };
  const show = (key: string) => {
    setOpened(key);
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    // Pos baru yang ditutup sebelum diberi nama berarti tidak jadi.
    setDrafts((list) =>
      list.filter((d) => !(d.key === opened && d.id === null && d.name.trim() === '')),
    );
  };
  const add = (parentKey: string | null) => {
    const draft = newDraft(parentKey, drafts);
    setDrafts((list) => [...list, draft]);
    show(draft.key);
  };
  const move = (key: string, delta: -1 | 1) =>
    setDrafts((list) => {
      const item = list.find((d) => d.key === key);
      if (!item) return list;
      const siblings = list.filter((d) => !d.archived && d.parentKey === item.parentKey);
      const target = siblings[siblings.indexOf(item) + delta];
      if (!target) return list;
      const next = [...list];
      const [a, b] = [next.indexOf(item), next.indexOf(target)];
      [next[a], next[b]] = [target, item];
      return next;
    });
  const archive = (key: string, moveTo: string | null) =>
    setDrafts((list) =>
      list.flatMap((d) => {
        if (d.key !== key && d.parentKey !== key) return d;
        // Pos yang belum pernah disimpan cukup dibuang.
        return d.id === null || d.archived ? [] : { ...d, archived: true, moveTo };
      }),
    );
  const restore = (draft: PocketDraft) =>
    setDrafts((list) =>
      list.map((d) =>
        d.key === draft.key || d.key === draft.parentKey
          ? { ...d, archived: false, moveTo: null }
          : d,
      ),
    );

  const store = async (redivide: boolean) => {
    if (!pockets || !incomes || !transfers) return;
    setAsking(false);
    setSaving(true);
    try {
      await undoable(
        t('finance.rules.saved'),
        ['finance_pockets', 'finance_incomes', 'finance_transfers'],
        () =>
          saveSharing({
            repos: { pockets, incomes, transfers },
            drafts,
            state,
            redivide,
            now: new Date(),
          }),
      );
      void navigate(backTo, { replace: true });
    } catch (error) {
      setSaving(false);
      throw error;
    }
  };
  const submit = () => {
    const wrong = Object.keys(check.fields);
    setErrors([...wrong, ...check.issues.map((i) => i.code)]);
    // Kolom yang salah bisa ada di lembar pos (nama, tanggal tagihan), jadi lembarnya dibuka.
    const hidden = wrong.find((key) => check.fields[key]?.some((f) => f !== 'value'));
    if (hidden) show(hidden);
    if (!check.ok) return;
    if (!dirty) {
      void navigate(backTo, { replace: true });
      return;
    }
    const divided = state.rows.incomes.some(
      (i) => i.deleted_at === null && i.period_start === state.period.start,
    );
    if (divided && splitChanged(drafts, state.rows.pockets)) setAsking(true);
    else void store(false);
  };

  const issue = check.issues[0];
  const current = drafts.find((d) => d.key === opened && !d.archived);
  const siblings = current ? live.filter((d) => d.parentKey === current.parentKey) : [];
  const family = current ? [current, ...childrenOf(current.key)] : [];

  const row = (d: PocketDraft) => {
    const amount = amounts?.get(d.key);
    const invalid = errors.length > 0 && check.fields[d.key]?.includes('value') === true;
    const note =
      d.rule === 'percent'
        ? amount === undefined
          ? null
          : formatRupiah(amount)
        : t(`finance.rules.${d.rule}`);
    return (
      <div className="relative flex items-center gap-3 py-2.5 text-sm">
        <div className="min-w-0 flex-1">
          <button
            type="button"
            className={cn(
              'text-left wrap-break-word',
              d.parentKey === null && 'font-medium',
              ROW_LINK_CLASS,
            )}
            onClick={() => show(d.key)}
          >
            {d.name || t('finance.rules.add')}
          </button>
          {note ? <span className="block text-muted-foreground tabular-nums">{note}</span> : null}
        </div>
        {d.rule === 'percent' ? (
          <span className="relative z-10 flex shrink-0 items-center gap-1.5">
            <input
              aria-label={t('finance.rules.percentOf', { name: d.name })}
              aria-invalid={invalid ? true : undefined}
              inputMode="decimal"
              value={d.valueText}
              placeholder="0"
              onChange={(e) =>
                patch(d.key, { valueText: e.target.value.replace(/[^\d.,]/g, '').slice(0, 5) })
              }
              className={cn(
                'h-11 w-16 rounded-md border border-input bg-card px-2.5 text-right text-base tabular-nums outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm',
                invalid && 'border-destructive',
              )}
            />
            <span aria-hidden="true">%</span>
          </span>
        ) : (
          <span className="tabular-nums">
            {d.rule === 'fixed'
              ? formatRupiah(ruleValue(d) ?? 0)
              : amount === undefined
                ? ''
                : formatRupiah(amount)}
          </span>
        )}
        <ChevronRight
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground"
          strokeWidth={1.75}
        />
      </div>
    );
  };

  return (
    <>
      <form
        ref={form}
        className={SAVE_FORM_CLASS}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="flex max-w-2xl min-w-0 flex-col gap-6">
          <div>
            {basis === null ? null : (
              <p className="mb-2 text-sm text-muted-foreground">
                {t('finance.rules.example', { amount: formatRupiah(basis) })}
              </p>
            )}
            <ul className="divide-y border-y">
              {tops.map((d) => {
                const children = childrenOf(d.key);
                const total = amounts?.get(d.key) ?? 0;
                const rest =
                  total - children.reduce((sum, c) => sum + (amounts?.get(c.key) ?? 0), 0);
                return (
                  <li key={d.key}>
                    {row(d)}
                    {children.length > 0 ? (
                      <ul className="mb-2 border-l pl-4">
                        {children.map((c) => (
                          <li key={c.key}>{row(c)}</li>
                        ))}
                        {rest > 0 ? (
                          <li className="flex justify-between gap-4 py-2.5 text-sm text-muted-foreground">
                            <span>{t('finance.pocket.rest', { name: d.name })}</span>
                            <span className="tabular-nums">{formatRupiah(rest)}</span>
                          </li>
                        ) : null}
                      </ul>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            <Button
              type="button"
              variant="link"
              size="link"
              className="mt-2 my-0 px-0"
              onClick={() => add(null)}
            >
              <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {t('finance.rules.add')}
            </Button>
          </div>
          {archived.length > 0 ? (
            <div className="border-y">
              <Fold open={showArchived} onToggle={() => setShowArchived((v) => !v)}>
                {t('finance.rules.archivedCount', { count: archived.length })}
              </Fold>
              {showArchived ? (
                <ul className="divide-y border-t text-sm">
                  {archived.map((d) => (
                    <li key={d.key} className="flex items-center justify-between gap-4 py-2">
                      <span className="min-w-0 wrap-break-word">{d.name}</span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label={t('finance.rules.restoreName', { name: d.name })}
                        onClick={() => restore(d)}
                      >
                        {t('finance.rules.restore')}
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>
        <SaveBar>
          <div className="flex w-full flex-wrap items-center justify-between gap-x-4 text-sm">
            <p
              role="status"
              className={cn(
                issue
                  ? errors.length > 0
                    ? 'font-medium text-destructive'
                    : 'font-medium'
                  : 'text-muted-foreground',
              )}
            >
              {statusText(issue, drafts, nameOf, t)}
            </p>
            {issue && issue.code !== 'remainder_many' ? (
              <Button
                type="button"
                variant="link"
                size="link"
                className="px-0 text-foreground underline underline-offset-4"
                onClick={() => setDrafts((list) => balanceDrafts(list, issue.parentId, touched))}
              >
                {t('finance.rules.balance')}
              </Button>
            ) : null}
          </div>
          <Button
            type="button"
            size="lg"
            variant="ghost"
            onClick={() => void navigate(backTo, { replace: true })}
          >
            {t('finance.cancel')}
          </Button>
          <Button type="submit" size="lg" className="lg:flex-1" disabled={saving}>
            {t('finance.save')}
          </Button>
        </SaveBar>
      </form>
      <PocketRuleSheet
        open={open && current !== undefined}
        onClose={close}
        draft={current}
        parentName={current?.parentKey ? nameOf(current.parentKey) : null}
        errors={current ? (check.fields[current.key] ?? []) : []}
        estimate={current ? (amounts?.get(current.key) ?? null) : null}
        goals={state.goals.filter((g) => !g.goal.is_done).map((g) => g.goal)}
        heirs={live.filter(
          (d) => !family.includes(d) && d.id !== null && childrenOf(d.key).length === 0,
        )}
        content={family.reduce((sum, d) => sum + (state.balances.pockets[d.key]?.own ?? 0), 0)}
        canMove={{
          up: current !== undefined && siblings.indexOf(current) > 0,
          down: current !== undefined && siblings.indexOf(current) < siblings.length - 1,
        }}
        onPatch={(change) => (current ? patch(current.key, change) : undefined)}
        onMove={(delta) => (current ? move(current.key, delta) : undefined)}
        onArchive={(moveTo) => (current ? archive(current.key, moveTo) : undefined)}
        onAddChild={
          current?.parentKey === null && current.name.trim() !== '' ? () => add(current.key) : null
        }
      />
      <ChoiceDialog
        open={asking}
        title={t('finance.rules.when')}
        description={t('finance.rules.whenHint')}
        options={[
          { label: t('finance.rules.whenNow'), onSelect: () => void store(true) },
          {
            label: t('finance.rules.whenNext'),
            variant: 'outline',
            onSelect: () => void store(false),
          },
          { label: t('finance.cancel'), variant: 'ghost', onSelect: () => setAsking(false) },
        ]}
      />
      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onOpenChange={(next) => {
          if (!next && blocker.state === 'blocked') blocker.reset();
        }}
        title={t('finance.rules.leaveTitle')}
        description={t('finance.rules.leaveHint')}
        confirmLabel={t('finance.rules.leave')}
        cancelLabel={t('finance.rules.stay')}
        destructive
        onConfirm={() => {
          if (blocker.state === 'blocked') blocker.proceed();
        }}
      />
    </>
  );
}

/** Uang masuk yang dipakai sebagai contoh: gaji, atau uang masuk yang terakhir. */
function exampleIncome(state: FinanceState): number | null {
  if (state.settings.incomeType === 'fixed' && state.settings.salaryAmount) {
    return state.settings.salaryAmount;
  }
  const last = state.rows.incomes
    .filter((i) => i.deleted_at === null)
    .sort((a, b) => b.received_on.localeCompare(a.received_on))[0];
  return last?.amount ?? null;
}

function statusText(
  issue: RuleIssue | undefined,
  drafts: readonly PocketDraft[],
  nameOf: (key: string | null) => string,
  t: ReturnType<typeof useTranslation>['t'],
): string {
  if (!issue) return t('finance.rules.even');
  if (issue.code === 'remainder_many') return t('finance.rules.oneRemainder');
  const total = percentTotal(drafts, issue.parentId);
  const amount = formatPercent(Math.abs(FULL - total));
  if (issue.parentId !== null) {
    return t('finance.rules.childOver', { name: nameOf(issue.parentId), amount });
  }
  return t(total > FULL ? 'finance.rules.over' : 'finance.rules.under', { amount });
}
