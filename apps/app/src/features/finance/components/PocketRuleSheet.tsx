import type { FinanceGoalRow } from '@lazy-breaker/core';
import {
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  Switch,
  TextField,
} from '@lazy-breaker/ui';
import { Archive, ArrowDown, ArrowUp, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { SelectField } from '@/shared/SelectField';
import { SheetActions } from '@/shared/SheetActions';
import { SplitPicture } from '@/shared/pictures/SplitPicture';
import { formatRupiah, parseRupiah } from '../lib/format';
import type { FieldError, PocketDraft } from '../lib/rules-draft';

const RULES = ['percent', 'fixed', 'remainder'] as const;
const ROLLOVERS = ['carry', 'to_goal', 'reset'] as const;

export interface PocketRuleProps {
  draft: PocketDraft;
  parentName: string | null;
  errors: readonly FieldError[];
  /** Kira-kira dapat berapa dari satu uang masuk. */
  estimate: number | null;
  goals: readonly FinanceGoalRow[];
  /** Pos lain yang bisa menerima isinya, dan berapa isinya sekarang (dengan sub-posnya). */
  heirs: readonly PocketDraft[];
  content: number;
  canMove: { up: boolean; down: boolean };
  onPatch: (change: Partial<PocketDraft>) => void;
  onMove: (delta: -1 | 1) => void;
  onArchive: (moveTo: string | null) => void;
  /** Hanya pos utama yang bisa punya sub-pos. */
  onAddChild: (() => void) | null;
}

/** Pengaturan satu pos di halaman Pembagian uang. Semuanya baru tersimpan lewat Simpan halamannya. */
export function PocketRuleSheet({
  open,
  onClose,
  ...props
}: Omit<PocketRuleProps, 'draft'> & {
  draft: PocketDraft | undefined;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Sheet open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <SheetContent desktop="right">
        {props.draft ? (
          <PocketRule key={props.draft.key} {...props} draft={props.draft} onClose={onClose} />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function PocketRule({
  draft: d,
  parentName,
  errors,
  estimate,
  goals,
  heirs,
  content,
  canMove,
  onPatch,
  onMove,
  onArchive,
  onAddChild,
  onClose,
}: PocketRuleProps & { onClose: () => void }) {
  const { t } = useTranslation();
  const [showErrors, setShowErrors] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const isNew = d.id === null;
  // Target yang sudah dihapus tidak menerima apa pun lagi: sisanya tetap di posnya.
  const rollover =
    d.rollover === 'to_goal' && !goals.some((g) => g.id === d.goalId) ? 'carry' : d.rollover;
  const title = isNew
    ? parentName === null
      ? t('finance.rules.add')
      : t('finance.rules.addChildTo', { name: parentName })
    : d.name || t('finance.rules.add');

  if (archiving) {
    return (
      <ArchiveStep
        name={d.name}
        heirs={heirs}
        content={content}
        onCancel={() => setArchiving(false)}
        onArchive={(moveTo) => {
          onArchive(moveTo);
          onClose();
        }}
      />
    );
  }
  return (
    <form
      className="contents"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setShowErrors(true);
        if (errors.length === 0) onClose();
      }}
    >
      <SheetHeader picture={<SplitPicture />} closeLabel={t('common.close')}>
        {title}
      </SheetHeader>
      <SheetDescription className={parentName === null ? 'sr-only' : 'mt-0'}>
        {parentName === null
          ? t('finance.rules.sheetHint')
          : t('finance.pocket.partOf', { name: parentName })}
      </SheetDescription>
      <TextField
        label={t('finance.rules.name')}
        placeholder={t('finance.rules.namePlaceholder')}
        maxLength={40}
        autoFocus={isNew}
        value={d.name}
        error={showErrors && errors.includes('name') ? t('finance.rules.nameError') : null}
        onChange={(e) => onPatch({ name: e.target.value })}
      />
      <div className="flex flex-col gap-4">
        <ChoiceGroup
          variant="list"
          name={`rule-${d.key}`}
          legend={t('finance.rules.rule')}
          value={d.rule}
          onChange={(rule) => onPatch({ rule, valueText: '' })}
          options={RULES.map((rule) => ({ value: rule, labelKey: `finance.rules.${rule}` }))}
        />
        <p className="-mt-2 text-sm text-muted-foreground">{t(`finance.rules.${d.rule}Hint`)}</p>
        {d.rule === 'remainder' ? null : (
          <TextField
            label={t(d.rule === 'fixed' ? 'finance.amount' : 'finance.rules.percentValue')}
            inputMode={d.rule === 'fixed' ? 'numeric' : 'decimal'}
            placeholder={d.rule === 'fixed' ? 'Rp0' : '0'}
            inputClassName={d.rule === 'percent' ? 'max-w-32' : undefined}
            value={d.rule === 'fixed' ? formatAmount(parseRupiah(d.valueText)) : d.valueText}
            error={
              showErrors && errors.includes('value')
                ? t(`finance.rules.valueError.${d.rule}`)
                : null
            }
            hint={
              d.rule === 'percent' && estimate !== null
                ? t('finance.rules.about', { amount: formatRupiah(estimate) })
                : undefined
            }
            onChange={(e) =>
              onPatch({
                valueText:
                  d.rule === 'fixed'
                    ? String(parseRupiah(e.target.value) ?? '')
                    : e.target.value.replace(/[^\d.,]/g, ''),
              })
            }
          />
        )}
      </div>
      <label className="flex cursor-pointer items-center justify-between gap-4 text-sm">
        <span>
          <span className="block font-medium">{t('finance.rules.daily')}</span>
          <span className="mt-1 block text-muted-foreground">{t('finance.rules.dailyHint')}</span>
        </span>
        <Switch
          aria-label={t('finance.rules.daily')}
          checked={d.isDaily}
          onCheckedChange={(isDaily) => onPatch({ isDaily })}
        />
      </label>
      <TextField
        label={t('finance.rules.dueDay')}
        hint={t('finance.rules.dueDayHint')}
        inputMode="numeric"
        inputClassName="max-w-32"
        value={d.dueDayText}
        error={errors.includes('dueDay') ? t('finance.rules.dueDayError') : null}
        onChange={(e) => onPatch({ dueDayText: e.target.value.replace(/\D/g, '').slice(0, 2) })}
      />
      <div className="flex flex-col gap-4">
        <SelectField
          label={t('finance.rules.rollover')}
          value={rollover}
          onChange={(value) => {
            const next = ROLLOVERS.find((r) => r === value) ?? 'carry';
            onPatch({
              rollover: next,
              goalId: next === 'to_goal' ? (d.goalId ?? goals[0]?.id ?? null) : null,
            });
          }}
        >
          {ROLLOVERS.filter((r) => r !== 'to_goal' || goals.length > 0).map((r) => (
            <option key={r} value={r}>
              {t(`finance.rules.rolloverTo.${r}`)}
            </option>
          ))}
        </SelectField>
        {rollover === 'to_goal' ? (
          <SelectField
            label={t('finance.rules.goal')}
            value={d.goalId ?? ''}
            onChange={(goalId) => onPatch({ goalId })}
          >
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </SelectField>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {onAddChild ? (
          <Button type="button" size="sm" variant="outline" onClick={onAddChild}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            {t('finance.rules.addChild')}
          </Button>
        ) : null}
        {canMove.up ? (
          <Button type="button" size="sm" variant="outline" onClick={() => onMove(-1)}>
            <ArrowUp aria-hidden="true" strokeWidth={1.75} />
            {t('finance.rules.up')}
          </Button>
        ) : null}
        {canMove.down ? (
          <Button type="button" size="sm" variant="outline" onClick={() => onMove(1)}>
            <ArrowDown aria-hidden="true" strokeWidth={1.75} />
            {t('finance.rules.down')}
          </Button>
        ) : null}
      </div>
      <SheetActions
        danger={
          <Button
            type="button"
            variant="ghost"
            className="text-destructive"
            onClick={() => {
              if (isNew) {
                onArchive(null);
                onClose();
              } else setArchiving(true);
            }}
          >
            <Archive aria-hidden="true" strokeWidth={1.75} />
            {t(isNew ? 'finance.rules.discardPocket' : 'finance.rules.archive')}
          </Button>
        }
      >
        <Button type="submit">{t('finance.rules.finish')}</Button>
      </SheetActions>
    </form>
  );
}

const formatAmount = (value: number | null) => (value === null ? '' : formatRupiah(value));

/** Isinya harus punya tujuan: tanpa ditanya, uangnya terlihat hilang (K29). */
function ArchiveStep({
  name,
  heirs,
  content,
  onCancel,
  onArchive,
}: {
  name: string;
  heirs: readonly PocketDraft[];
  content: number;
  onCancel: () => void;
  onArchive: (moveTo: string | null) => void;
}) {
  const { t } = useTranslation();
  const [moveTo, setMoveTo] = useState(heirs[0]?.key ?? null);
  return (
    <>
      <SheetHeader picture={<SplitPicture />} closeLabel={t('common.close')}>
        {t('finance.rules.archiveTitle', { name })}
      </SheetHeader>
      <SheetDescription className="mt-0">{t('finance.rules.archiveHint')}</SheetDescription>
      {content !== 0 && moveTo !== null ? (
        <SelectField
          label={t(content > 0 ? 'finance.rules.archiveMove' : 'finance.rules.archiveCover', {
            amount: formatRupiah(Math.abs(content)),
          })}
          value={moveTo}
          onChange={setMoveTo}
        >
          {heirs.map((h) => (
            <option key={h.key} value={h.key}>
              {h.name}
            </option>
          ))}
        </SelectField>
      ) : null}
      <SheetActions>
        <Button type="button" variant="outline" onClick={onCancel}>
          {t('finance.cancel')}
        </Button>
        <Button type="button" onClick={() => onArchive(content === 0 ? null : moveTo)}>
          {t('finance.rules.archive')}
        </Button>
      </SheetActions>
    </>
  );
}
