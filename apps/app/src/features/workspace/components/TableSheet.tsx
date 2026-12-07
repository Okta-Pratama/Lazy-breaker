import { tableOptionIssues, type TableOptions } from '@lazy-breaker/core';
import {
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  TextField,
} from '@lazy-breaker/ui';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';

const DEFAULT_TABLE: TableOptions = {
  rows: 3,
  cols: 3,
  cellWidth: 160,
  cellHeight: 48,
  header: true,
};

export type TableSheetMode =
  | { kind: 'insert' }
  | {
      kind: 'resize';
      options: TableOptions;
      /** Jumlah sel berisi yang terbuang untuk ukuran tertentu. */
      dropped: (next: TableOptions) => number;
    };

/** Dialog Tabel (06 §4): sisipkan tabel baru atau ubah ukuran tabel yang dipilih. */
export function TableSheet({
  mode,
  onClose,
  onSubmit,
}: {
  mode: TableSheetMode | null;
  onClose: () => void;
  onSubmit: (options: TableOptions) => void;
}) {
  const { t } = useTranslation();
  const resize = mode?.kind === 'resize';
  return (
    <Sheet open={mode !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent className="mx-auto w-full max-w-lg">
        <SheetTitle>
          {resize ? t('workspace.table.resizeTitle') : t('workspace.table.title')}
        </SheetTitle>
        <SheetDescription className="text-sm text-muted-foreground">
          {t('workspace.table.note')}
        </SheetDescription>
        {mode ? <TableForm mode={mode} onClose={onClose} onSubmit={onSubmit} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function TableForm({
  mode,
  onClose,
  onSubmit,
}: {
  mode: TableSheetMode;
  onClose: () => void;
  onSubmit: (options: TableOptions) => void;
}) {
  const { t } = useTranslation();
  const start = mode.kind === 'resize' ? mode.options : DEFAULT_TABLE;
  const [values, setValues] = useState({
    rows: String(start.rows),
    cols: String(start.cols),
    cellWidth: String(start.cellWidth),
    cellHeight: String(start.cellHeight),
  });
  const [header, setHeader] = useState(start.header);
  const options: TableOptions = {
    rows: Number(values.rows),
    cols: Number(values.cols),
    cellWidth: Number(values.cellWidth),
    cellHeight: Number(values.cellHeight),
    header,
  };
  const issues = tableOptionIssues(options);
  const dropped = mode.kind === 'resize' && issues.length === 0 ? mode.dropped(options) : 0;

  const submit = (e: SyntheticEvent) => {
    e.preventDefault();
    if (issues.length === 0) onSubmit(options);
  };

  const field = (key: keyof typeof values) => (
    <TextField
      label={t(`workspace.table.${key}`)}
      type="number"
      inputMode="numeric"
      value={values[key]}
      error={issues.includes(key) ? t('workspace.table.invalid') : null}
      onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
    />
  );

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        {field('rows')}
        {field('cols')}
        {field('cellWidth')}
        {field('cellHeight')}
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={header}
          onChange={(e) => setHeader(e.target.checked)}
          className="size-4"
        />
        {t('workspace.table.header')}
      </label>
      {dropped > 0 ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {t('workspace.table.dropped', { count: dropped })}
        </p>
      ) : null}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          {t('workspace.cancel')}
        </Button>
        <Button type="submit" disabled={issues.length > 0}>
          {mode.kind === 'resize' ? t('workspace.table.apply') : t('workspace.table.insert')}
        </Button>
      </div>
    </form>
  );
}
