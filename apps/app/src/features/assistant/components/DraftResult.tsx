import { addDays, type MoneyDraft } from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import { Check } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatHistoryDay, formatRupiah, parseRupiah, type MoneyDrafts } from '@/features/finance';
import { DateRow, SelectRow, TextRow } from '@/shared/SettingRows';
import { SELECT_CLASS } from '@/shared/SelectField';
import type { BackState } from '@/shared/use-back-to';
import type { ThreadEntry } from '../lib/thread';

type DraftEntry = Extract<ThreadEntry, { kind: 'draft' }>;
const BACK: BackState = { back: '/assistant' };

/**
 * Rancangan dari Asisten: jumlahnya besar supaya mudah dicocokkan, lalu Simpan, Ubah, atau Batal.
 * Tidak ada yang tersimpan sebelum tombol Simpan ditekan.
 */
export function DraftResult({
  entry,
  money,
  onPatch,
}: {
  entry: DraftEntry;
  money: MoneyDrafts;
  onPatch: (patch: Partial<DraftEntry>) => void;
}) {
  const { t, i18n } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [missing, setMissing] = useState<'amount' | 'pocket' | 'date' | null>(null);
  const [busy, setBusy] = useState(false);
  const amountId = useId();
  const { draft } = entry;
  const change = (patch: Partial<MoneyDraft>) => {
    setMissing(null);
    onPatch({ draft: { ...draft, ...patch } });
  };
  const pocket = money.pockets.find((p) => p.id === draft.pocketId);
  const out = draft.kind === 'out';
  const kindLabel = t(out ? 'assistant.draft.out' : 'assistant.draft.in');

  if (entry.state === 'dropped') {
    return <p className="text-sm text-muted-foreground">{t('assistant.draft.dropped')}</p>;
  }
  if (entry.state === 'saved') {
    const what = {
      note: draft.note || kindLabel,
      amount: formatRupiah(draft.amount),
      pocket: pocket?.name ?? '',
    };
    return (
      <div className="flex items-start gap-3">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-sky-soft text-sky">
          <Check aria-hidden="true" className="size-4" strokeWidth={2} />
        </span>
        <p className="min-w-0 flex-1 wrap-break-word">
          {t(out && pocket ? 'assistant.draft.savedOut' : 'assistant.draft.savedIn', what)}
        </p>
        {entry.undo ? (
          <Button
            variant="link"
            size="link"
            className="text-sky"
            disabled={busy}
            onClick={() => {
              const { undo } = entry;
              if (!undo) return;
              setBusy(true);
              void undo().then(() => {
                setBusy(false);
                onPatch({ state: 'open', undo: null });
              });
            }}
          >
            {t('undo.action')}
          </Button>
        ) : null}
      </div>
    );
  }

  const replaced = money.replaces(draft);
  const blocked = money.cannotDivide(draft);
  const save = async () => {
    const problem =
      draft.amount < 1
        ? 'amount'
        : out && !pocket
          ? 'pocket'
          : draft.day > money.today || draft.day < addDays(money.today, -366)
            ? 'date'
            : null;
    setMissing(problem);
    if (problem) {
      if (problem !== 'pocket') setEditing(true);
      return;
    }
    setBusy(true);
    try {
      const undo = await money.save(draft);
      setEditing(false);
      onPatch({ state: 'saved', undo });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="group"
      aria-label={t('assistant.draft.label', { kind: kindLabel })}
      className={cn('grid gap-8', entry.photo && 'lg:grid-cols-[10.5rem_minmax(0,1fr)]')}
    >
      {entry.photo ? (
        <img
          src={entry.photo}
          alt={t('assistant.photo.alt')}
          className="hidden max-h-72 w-full rounded-md object-cover object-top lg:block"
        />
      ) : null}
      <div className="min-w-0 max-w-xl">
        {editing ? (
          <div className="mb-3">
            <label htmlFor={amountId} className="text-sm text-muted-foreground">
              {kindLabel}
            </label>
            <input
              id={amountId}
              inputMode="numeric"
              autoComplete="off"
              value={draft.amount > 0 ? formatRupiah(draft.amount) : ''}
              aria-invalid={missing === 'amount' ? true : undefined}
              onChange={(e) =>
                change({ amount: Math.min(parseRupiah(e.target.value) ?? 0, 999_999_999_999) })
              }
              className={cn(
                SELECT_CLASS,
                'mt-1 block h-14 w-full text-2xl font-semibold tabular-nums sm:text-2xl',
                missing === 'amount' && 'border-destructive',
              )}
            />
            {missing === 'amount' ? (
              <p className="mt-1 text-sm font-medium text-destructive">
                {t('finance.amountError')}
              </p>
            ) : null}
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">{kindLabel}</p>
            <p className="mb-3 text-[min(2.25rem,9.5vw)] leading-[1.2] font-semibold tracking-tight tabular-nums lg:text-[2.625rem]">
              {formatRupiah(draft.amount)}
            </p>
          </>
        )}
        <ul className="divide-y border-y">
          {editing ? (
            <TextRow
              label={t('assistant.draft.note')}
              value={draft.note}
              maxLength={200}
              onChange={(note) => change({ note })}
            />
          ) : (
            <Fact
              label={t('assistant.draft.note')}
              value={draft.note || t('assistant.draft.noNote')}
            />
          )}
          {out ? (
            <SelectRow
              label={t('assistant.draft.pocket')}
              value={pocket?.id ?? ''}
              error={missing === 'pocket' ? t('finance.expense.pocketError') : null}
              onChange={(id) => change({ pocketId: id || null })}
            >
              {pocket ? null : <option value="">{t('assistant.draft.choosePocket')}</option>}
              {money.pockets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </SelectRow>
          ) : money.hasSalary ? (
            <SelectRow
              label={t('finance.income.kind')}
              value={draft.salary ? 'salary' : 'other'}
              onChange={(value) => change({ salary: value === 'salary' })}
            >
              <option value="salary">{t('finance.income.salary')}</option>
              <option value="other">{t('finance.income.otherKind')}</option>
            </SelectRow>
          ) : null}
          {editing ? (
            <DateRow
              label={t('finance.expense.date')}
              value={draft.day}
              min={addDays(money.today, -366)}
              max={money.today}
              error={missing === 'date' ? t('finance.expense.dateError') : null}
              onChange={(day) => {
                if (day) change({ day });
              }}
            />
          ) : (
            <Fact
              label={t('finance.expense.date')}
              value={formatHistoryDay(draft.day, money.today, i18n.language, t)}
            />
          )}
        </ul>
        {entry.photo ? (
          <p className="mt-2.5 text-sm text-muted-foreground">{t('assistant.draft.checkPhoto')}</p>
        ) : null}
        {!out && !blocked ? (
          <p className="mt-2.5 text-sm text-muted-foreground">
            {replaced ? t('finance.income.replaceSalary', replaced) : t('assistant.draft.divided')}
          </p>
        ) : null}
        {blocked ? (
          <p role="alert" className="mt-2.5 text-sm text-destructive">
            {t('finance.income.rulesInvalid')}{' '}
            <Link
              to="/finance/rules"
              state={BACK}
              className="font-medium underline underline-offset-4"
            >
              {t('finance.rules.title')}
            </Link>
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <Button className="max-sm:flex-1" disabled={busy || blocked} onClick={() => void save()}>
            {t('finance.save')}
          </Button>
          <Button
            variant="outline"
            className="max-sm:flex-1"
            aria-pressed={editing}
            onClick={() => setEditing((on) => !on)}
          >
            {t(editing ? 'assistant.draft.doneEditing' : 'assistant.draft.edit')}
          </Button>
          <Button variant="ghost" onClick={() => onPatch({ state: 'dropped' })}>
            {t('finance.cancel')}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Baris yang hanya dibaca; tingginya sama dengan baris isian supaya tidak melompat saat diubah. */
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4 lg:py-3">
      <span className="font-medium">{label}</span>
      <span className="min-w-0 text-right wrap-break-word text-muted-foreground">{value}</span>
    </li>
  );
}
