import type { FinanceTransferRow } from '@lazy-breaker/core';
import {
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  TextField,
} from '@lazy-breaker/ui';
import { Trash2 } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useRepository } from '@/app/data/hooks';
import { SelectField } from '@/shared/SelectField';
import { SheetActions } from '@/shared/SheetActions';
import { useUndoableAction } from '@/shared/use-undoable';
import { SplitPicture } from '@/shared/pictures/SplitPicture';
import { formatRupiah, parseRupiah } from '../lib/format';
import { perDayAfterMove, pocketName } from '../lib/pockets';
import type { FinanceState } from '../lib/use-finance';

export interface MoveIntent {
  /** Pos asal yang diusulkan. */
  from?: string;
  /** Pos atau target tujuan yang diusulkan. */
  to?: string;
  /** Nominal yang ditawarkan sebagai tombol; yang terakhir langsung terisi. */
  amounts?: readonly number[];
  /** Pemindahan lama yang sedang dibuka dari Riwayat. */
  existing?: FinanceTransferRow;
}

/**
 * Satu lembar untuk semua uang yang berpindah: antarpos, menutup pos yang lewat batas, memakai
 * simpanan, dan menyisihkan ke target.
 */
export function MoveSheet({
  state,
  intent,
  onClose,
}: {
  state: FinanceState;
  intent: MoveIntent | null;
  onClose: () => void;
}) {
  // Isinya bertahan selama lembarnya bergerak keluar.
  const [shown, setShown] = useState(intent);
  if (intent !== null && intent !== shown) setShown(intent);
  return (
    <Sheet open={intent !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent>
        {shown ? <MoveForm state={state} intent={shown} onClose={onClose} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function MoveForm({
  state,
  intent,
  onClose,
}: {
  state: FinanceState;
  intent: MoveIntent;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const repo = useRepository('finance_transfers');
  const undoable = useUndoableAction();
  const { existing } = intent;
  const active = state.activePockets;
  const goals = state.goals.filter(
    (g) => !g.goal.is_done || g.goal.id === (existing?.to_goal_id ?? intent.to),
  );
  // Pemindahan yang sedang diubah dianggap belum terjadi, supaya tidak terhitung dua kali.
  const own = (id: string) =>
    (state.balances.pockets[id]?.own ?? 0) +
    (existing?.from_pocket_id === id ? existing.amount : 0) -
    (existing?.to_pocket_id === id ? existing.amount : 0);
  const hasChildren = (id: string) => active.some((c) => c.parent_id === id);
  const nameOf = (id: string) =>
    hasChildren(id)
      ? t('finance.pocket.rest', { name: pocketName(state.rows, id) })
      : pocketName(state.rows, id);

  const wantedTo = existing?.to_goal_id ?? existing?.to_pocket_id ?? intent.to ?? null;
  const sources = active.filter((p) => own(p.id) > 0);
  // Uang harian dipakai paling akhir: mengambil dari sana mengurangi jatah makan tiap hari.
  const best = [...sources]
    .filter((p) => p.id !== wantedTo)
    .sort(
      (a, b) =>
        Number(state.daily.spendIds.has(a.id)) - Number(state.daily.spendIds.has(b.id)) ||
        own(b.id) - own(a.id),
    )[0];
  const wantedFrom = existing?.from_pocket_id ?? intent.from ?? null;
  const [pickedFrom, setFrom] = useState(wantedFrom);
  const from = sources.find((p) => p.id === pickedFrom)?.id ?? best?.id ?? null;
  const targets = active
    .filter((p) => p.id !== from && (!hasChildren(p.id) || p.id === wantedTo))
    .sort((a, b) => own(a.id) - own(b.id));
  const [pickedTo, setTo] = useState(wantedTo);
  const to = [...targets.map((p) => p.id), ...goals.map((g) => g.goal.id)].includes(pickedTo ?? '')
    ? pickedTo
    : (targets[0]?.id ?? null);
  const goal = goals.find((g) => g.goal.id === to)?.goal;
  const available = from ? own(from) : 0;

  const offered = (intent.amounts ?? []).filter((n) => n > 0 && n < available);
  const [amount, setAmount] = useState<number | null>(() => {
    const wanted = intent.amounts?.at(-1);
    if (existing || wanted === undefined) return existing?.amount ?? null;
    // Menutup pos yang minus boleh memakai seadanya; menabung tidak diusulkan sampai posnya kosong.
    return goal && wanted > available ? null : Math.min(wanted, available);
  });
  const [error, setError] = useState(false);
  const valid = amount !== null && amount > 0 && amount <= available;
  // Periode yang sudah ditutup tidak diubah nominalnya; menghapusnya tetap bisa.
  const closed = existing !== undefined && existing.period_start !== state.period.start;
  const toGoal = goal !== undefined && goal.id === wantedTo;

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    setError(!valid);
    if (!valid || !repo || !from || !to) return;
    const values = {
      from_pocket_id: from,
      to_pocket_id: goal ? null : to,
      to_goal_id: goal ? goal.id : null,
      amount,
    };
    await undoable(
      existing
        ? t('finance.changed')
        : t('finance.move.done', {
            amount: formatRupiah(amount),
            name: goal?.name ?? pocketName(state.rows, to),
          }),
      ['finance_transfers'],
      async () => {
        if (existing) await repo.update(existing.id, values);
        else
          await repo.create({
            ...values,
            kind: 'manual',
            period_start: state.period.start,
            note: null,
          });
      },
    );
    onClose();
  };

  const remove = async () => {
    if (!existing || !repo) return;
    await undoable(
      t('finance.move.removed', {
        amount: formatRupiah(existing.amount),
        name: pocketName(state.rows, existing.from_pocket_id),
      }),
      ['finance_transfers'],
      () => repo.softDelete(existing.id),
    );
    onClose();
  };

  const effect =
    valid && from && to && !existing
      ? { before: state.daily.perDay, after: perDayAfterMove(state, { from, to, amount }) }
      : null;
  const danger = existing ? (
    <Button
      type="button"
      variant="ghost"
      className="text-destructive"
      onClick={() => void remove()}
    >
      <Trash2 aria-hidden="true" strokeWidth={1.75} />
      {t('finance.delete')}
    </Button>
  ) : null;
  const title = toGoal
    ? t('finance.move.toGoal', { name: goal.name })
    : t(existing ? 'finance.move.editTitle' : 'finance.move.title');

  if (closed || !from || !to) {
    return (
      <>
        <SheetHeader picture={<SplitPicture />} closeLabel={t('common.close')}>
          {title}
        </SheetHeader>
        <SheetDescription className="mt-0">
          {closed
            ? t('finance.move.closed', {
                amount: formatRupiah(existing.amount),
                from: pocketName(state.rows, existing.from_pocket_id),
                to: goal?.name ?? pocketName(state.rows, existing.to_pocket_id),
              })
            : t('finance.move.nothing')}
        </SheetDescription>
        <SheetActions danger={danger}>
          <Button type="button" variant="outline" onClick={onClose}>
            {t('common.close')}
          </Button>
        </SheetActions>
      </>
    );
  }

  return (
    <form className="contents" onSubmit={(e) => void submit(e)} noValidate>
      <SheetHeader picture={<SplitPicture />} closeLabel={t('common.close')}>
        {title}
      </SheetHeader>
      <SheetDescription className="sr-only">{t('finance.move.hint')}</SheetDescription>
      <div className="flex flex-wrap gap-4">
        <SelectField
          className="flex-[1_1_10rem]"
          label={t('finance.move.from')}
          value={from}
          onChange={setFrom}
        >
          {sources.map((p) => (
            <option key={p.id} value={p.id}>
              {nameOf(p.id)} ({formatRupiah(own(p.id))})
            </option>
          ))}
        </SelectField>
        {toGoal ? null : (
          <SelectField
            className="flex-[1_1_10rem]"
            label={t('finance.move.to')}
            value={to}
            onChange={setTo}
          >
            <optgroup label={t('finance.move.pockets')}>
              {targets.map((p) => (
                <option key={p.id} value={p.id}>
                  {nameOf(p.id)} ({formatRupiah(own(p.id))})
                </option>
              ))}
            </optgroup>
            {goals.length > 0 ? (
              <optgroup label={t('finance.goals.title')}>
                {goals.map((g) => (
                  <option key={g.goal.id} value={g.goal.id}>
                    {g.goal.name}
                  </option>
                ))}
              </optgroup>
            ) : null}
          </SelectField>
        )}
      </div>
      <div>
        <TextField
          label={t('finance.amount')}
          inputMode="numeric"
          placeholder="Rp0"
          value={amount === null ? '' : formatRupiah(amount)}
          error={
            error && !valid ? t('finance.move.error', { amount: formatRupiah(available) }) : null
          }
          onChange={(e) => {
            setAmount(parseRupiah(e.target.value));
            setError(false);
          }}
        />
        <div className="mt-2 flex flex-wrap gap-2">
          {[...offered, available].map((n) => (
            <Button
              key={n}
              type="button"
              size="sm"
              variant={amount === n ? 'secondary' : 'outline'}
              aria-pressed={amount === n}
              onClick={() => {
                setAmount(n);
                setError(false);
              }}
            >
              {n === available
                ? t('finance.move.all', { amount: formatRupiah(n) })
                : formatRupiah(n)}
            </Button>
          ))}
        </div>
      </div>
      {effect ? (
        <p role="status" className="text-sm text-muted-foreground">
          {effect.after === effect.before
            ? t('finance.move.left', {
                name: pocketName(state.rows, from),
                amount: formatRupiah(available - (amount ?? 0)),
              })
            : t('finance.move.effect', {
                before: formatRupiah(effect.before),
                after: formatRupiah(effect.after),
              })}
        </p>
      ) : null}
      <SheetActions danger={danger}>
        <Button type="button" variant="outline" onClick={onClose}>
          {t('finance.cancel')}
        </Button>
        <Button type="submit">
          {t(existing ? 'finance.save' : toGoal ? 'finance.goals.save' : 'finance.move.submit')}
        </Button>
      </SheetActions>
    </form>
  );
}
