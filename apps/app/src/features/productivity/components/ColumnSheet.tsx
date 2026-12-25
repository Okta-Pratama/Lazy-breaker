import type { RowOf } from '@lazy-breaker/core';
import {
  Button,
  ConfirmDialog,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  Switch,
  TextField,
} from '@lazy-breaker/ui';
import { ArrowLeft, ArrowRight, Trash2 } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { SheetActions } from '@/shared/SheetActions';
import { useFocusError } from '@/shared/use-focus-error';

type Column = RowOf<'board_columns'>;

export interface ColumnPatch {
  title: string;
  wip_limit: number | null;
  is_done_column: boolean;
}

interface ColumnSheetProps {
  column: Column | null;
  cardCount: number;
  /** Urutannya di papan, mulai dari 0. */
  index: number;
  columnCount: number;
  onClose: () => void;
  onSave: (column: Column, patch: ColumnPatch) => Promise<void>;
  onMove: (column: Column, toIndex: number) => Promise<void>;
  onDelete: (column: Column) => Promise<void>;
}

/** Pengaturan kolom: nama, urutan, batas tugas, kolom selesai, hapus. */
export function ColumnSheet(props: ColumnSheetProps) {
  const { t } = useTranslation();
  const { column, onClose } = props;
  return (
    <Sheet open={column !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent>
        <SheetTitle>{t('focus.column.settings', { title: column?.title ?? '' })}</SheetTitle>
        <SheetDescription className="sr-only">{column?.title}</SheetDescription>
        {column ? <ColumnForm key={column.id} {...props} column={column} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function ColumnForm({
  column,
  cardCount,
  index,
  columnCount,
  onClose,
  onSave,
  onMove,
  onDelete,
}: ColumnSheetProps & { column: Column }) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(column.title);
  const [limit, setLimit] = useState(column.wip_limit ? String(column.wip_limit) : '');
  const [isDone, setIsDone] = useState(column.is_done_column);
  const [errors, setErrors] = useState<('title' | 'limit')[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const form = useFocusError(errors);

  const submit = (e: SyntheticEvent) => {
    e.preventDefault();
    const name = title.trim();
    const max = limit.trim() === '' ? null : Number(limit);
    const found: typeof errors = [];
    if (name === '') found.push('title');
    if (max !== null && (!Number.isInteger(max) || max <= 0)) found.push('limit');
    setErrors(found);
    if (found.length > 0) return;
    void onSave(column, { title: name, wip_limit: max, is_done_column: isDone }).then(onClose);
  };

  return (
    <form ref={form} onSubmit={submit} className="flex flex-col gap-6">
      <TextField
        label={t('focus.column.title')}
        value={title}
        maxLength={60}
        error={errors.includes('title') ? t('focus.board.columnMissing') : null}
        onChange={(e) => setTitle(e.target.value)}
      />
      {columnCount > 1 ? (
        <div className="grid grid-cols-2 gap-4">
          <Button
            type="button"
            variant="outline"
            disabled={index <= 0}
            onClick={() => void onMove(column, index - 1)}
          >
            <ArrowLeft aria-hidden="true" strokeWidth={1.75} />
            {t('focus.column.moveLeft')}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={index >= columnCount - 1}
            onClick={() => void onMove(column, index + 1)}
          >
            {t('focus.column.moveRight')}
            <ArrowRight aria-hidden="true" strokeWidth={1.75} />
          </Button>
        </div>
      ) : null}
      <TextField
        label={t('focus.column.limit')}
        hint={t('focus.column.limitHint')}
        type="number"
        inputMode="numeric"
        min={1}
        value={limit}
        onChange={(e) => setLimit(e.target.value)}
        error={errors.includes('limit') ? t('focus.column.limitError') : null}
      />
      <label className="flex cursor-pointer items-center justify-between gap-4 text-sm">
        <span>
          <span className="block font-medium">{t('focus.column.isDone')}</span>
          <span className="block text-muted-foreground">{t('focus.column.isDoneHint')}</span>
        </span>
        <Switch checked={isDone} onCheckedChange={setIsDone} />
      </label>
      <SheetActions
        danger={
          <Button
            type="button"
            variant="ghost"
            className="text-destructive"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 aria-hidden="true" strokeWidth={1.75} />
            {t('focus.column.delete')}
          </Button>
        }
      >
        <Button type="submit">{t('focus.save')}</Button>
      </SheetActions>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t('focus.column.deleteConfirmTitle')}
        description={
          cardCount > 0
            ? t('focus.column.deleteConfirmBody', { count: cardCount })
            : t('focus.column.deleteConfirmEmpty')
        }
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
