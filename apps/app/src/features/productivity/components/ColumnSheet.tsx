import type { RowOf } from '@lazy-breaker/core';
import {
  Button,
  ConfirmDialog,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  TextField,
} from '@lazy-breaker/ui';
import { Trash2 } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';

type Column = RowOf<'board_columns'>;

export interface ColumnPatch {
  title: string;
  wip_limit: number | null;
  is_done_column: boolean;
}

/** Pengaturan kolom: nama, batas WIP, kolom selesai, hapus. */
export function ColumnSheet({
  column,
  cardCount,
  onClose,
  onSave,
  onDelete,
}: {
  column: Column | null;
  cardCount: number;
  onClose: () => void;
  onSave: (column: Column, patch: ColumnPatch) => Promise<void>;
  onDelete: (column: Column) => Promise<void>;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={column !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent className="mx-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto">
        <SheetTitle>{t('focus.column.settings', { title: column?.title ?? '' })}</SheetTitle>
        <SheetDescription className="sr-only">{column?.title}</SheetDescription>
        {column ? (
          <ColumnForm
            key={column.id}
            column={column}
            cardCount={cardCount}
            onClose={onClose}
            onSave={onSave}
            onDelete={onDelete}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function ColumnForm({
  column,
  cardCount,
  onClose,
  onSave,
  onDelete,
}: {
  column: Column;
  cardCount: number;
  onClose: () => void;
  onSave: (column: Column, patch: ColumnPatch) => Promise<void>;
  onDelete: (column: Column) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(column.title);
  const [wip, setWip] = useState(column.wip_limit ? String(column.wip_limit) : '');
  const [isDone, setIsDone] = useState(column.is_done_column);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const titleError = title.trim() === '' || title.trim().length > 60;
  const wipValue = wip.trim() === '' ? null : Number(wip);
  const wipError = wipValue !== null && (!Number.isInteger(wipValue) || wipValue <= 0);

  const submit = async (e: SyntheticEvent) => {
    e.preventDefault();
    if (titleError || wipError) return;
    await onSave(column, { title: title.trim(), wip_limit: wipValue, is_done_column: isDone });
    onClose();
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4 py-2">
      <TextField
        label={t('focus.column.title')}
        value={title}
        maxLength={60}
        onChange={(e) => setTitle(e.target.value)}
      />
      <TextField
        label={t('focus.column.wipLimit')}
        hint={t('focus.column.wipHint')}
        type="number"
        inputMode="numeric"
        min={1}
        value={wip}
        onChange={(e) => setWip(e.target.value)}
        error={wipError ? t('focus.card.errors.estimate') : null}
      />
      <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
        <input
          type="checkbox"
          className="mt-0.5 size-5"
          checked={isDone}
          onChange={(e) => setIsDone(e.target.checked)}
        />
        <span>
          <span className="font-medium">{t('focus.column.isDone')}</span>
          <span className="block text-xs text-muted-foreground">
            {t('focus.column.isDoneHint')}
          </span>
        </span>
      </label>
      <div className="flex flex-wrap justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          className="text-destructive"
          onClick={() => setConfirmDelete(true)}
        >
          <Trash2 aria-hidden="true" strokeWidth={1.75} />
          {t('focus.column.delete')}
        </Button>
        <Button type="submit" disabled={titleError || wipError}>
          {t('focus.save')}
        </Button>
      </div>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t('focus.column.deleteConfirmTitle')}
        description={t('focus.column.deleteConfirmBody', { count: cardCount })}
        confirmLabel={t('focus.column.delete')}
        cancelLabel={t('focus.cancel')}
        destructive
        onConfirm={() => {
          void onDelete(column).then(onClose);
        }}
      />
    </form>
  );
}
