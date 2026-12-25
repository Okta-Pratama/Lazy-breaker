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
import { Archive, ArchiveRestore, Trash2 } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { SheetActions } from '@/shared/SheetActions';

interface BoardSettingsProps {
  open: boolean;
  board: RowOf<'boards'>;
  onClose: () => void;
  onRename: (title: string) => void;
  onArchive: () => void;
  onDelete: () => void;
}

/** Pengaturan papan: ganti nama, arsipkan, hapus. */
export function BoardSettings(props: BoardSettingsProps) {
  const { t } = useTranslation();
  return (
    <Sheet open={props.open} onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <SheetContent>
        <SheetTitle>{t('focus.board.settings')}</SheetTitle>
        <SheetDescription className="sr-only">{props.board.title}</SheetDescription>
        {props.open ? <SettingsForm {...props} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function SettingsForm({ board, onClose, onRename, onArchive, onDelete }: BoardSettingsProps) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(board.title);
  const [missing, setMissing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const Icon = board.is_archived ? ArchiveRestore : Archive;

  const submit = (e: SyntheticEvent) => {
    e.preventDefault();
    const name = title.trim();
    setMissing(name === '');
    if (name === '') return;
    if (name !== board.title) onRename(name);
    onClose();
  };

  return (
    <form className="flex flex-col gap-6" onSubmit={submit}>
      <TextField
        label={t('focus.boardName')}
        value={title}
        maxLength={80}
        error={missing ? t('focus.board.nameMissing') : null}
        onChange={(e) => {
          setTitle(e.target.value);
          setMissing(false);
        }}
      />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-y py-4">
        <p className="min-w-0 flex-[1_1_14rem] text-sm text-muted-foreground">
          {t(board.is_archived ? 'focus.board.unarchiveHint' : 'focus.board.archiveHint')}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            onArchive();
            onClose();
          }}
        >
          <Icon aria-hidden="true" strokeWidth={1.75} />
          {t(board.is_archived ? 'focus.board.unarchive' : 'focus.board.archive')}
        </Button>
      </div>
      <SheetActions
        danger={
          <Button
            type="button"
            variant="ghost"
            className="text-destructive"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 aria-hidden="true" strokeWidth={1.75} />
            {t('focus.board.delete')}
          </Button>
        }
      >
        <Button type="submit">{t('focus.save')}</Button>
      </SheetActions>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t('focus.board.deleteConfirmTitle')}
        description={t('focus.board.deleteConfirmBody')}
        confirmLabel={t('focus.board.delete')}
        cancelLabel={t('focus.cancel')}
        destructive
        onConfirm={onDelete}
      />
    </form>
  );
}
