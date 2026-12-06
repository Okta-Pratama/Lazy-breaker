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
import { Archive, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

/** Pengaturan board: ganti nama, arsipkan, hapus. */
export function BoardSettings({
  open,
  board,
  onClose,
  onRename,
  onArchive,
  onDelete,
}: {
  open: boolean;
  board: RowOf<'boards'>;
  onClose: () => void;
  onRename: (title: string) => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(board.title);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const valid = title.trim().length > 0 && title.trim().length <= 80;
  return (
    <Sheet open={open} onOpenChange={(o) => (o ? undefined : onClose())}>
      <SheetContent className="mx-auto w-full max-w-lg">
        <SheetTitle>{t('focus.board.settings')}</SheetTitle>
        <SheetDescription className="sr-only">{board.title}</SheetDescription>
        <form
          className="flex flex-col gap-4 py-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            onRename(title.trim());
            onClose();
          }}
        >
          <TextField
            label={t('focus.boardName')}
            value={title}
            maxLength={80}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="flex flex-wrap justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onArchive();
                  onClose();
                }}
              >
                <Archive aria-hidden="true" strokeWidth={1.75} />
                {board.is_archived ? t('focus.board.unarchive') : t('focus.board.archive')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="text-destructive"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 aria-hidden="true" strokeWidth={1.75} />
                {t('focus.board.delete')}
              </Button>
            </div>
            <Button type="submit" disabled={!valid}>
              {t('focus.save')}
            </Button>
          </div>
        </form>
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
      </SheetContent>
    </Sheet>
  );
}
