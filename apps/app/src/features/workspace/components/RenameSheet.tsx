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
import { TITLE_MAX } from '../lib/actions';
import type { WhiteboardRow } from '../lib/hooks';

export function RenameSheet({
  board,
  onClose,
  onSave,
}: {
  board: WhiteboardRow | null;
  onClose: () => void;
  onSave: (board: WhiteboardRow, title: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={board !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent className="mx-auto w-full max-w-lg">
        <SheetTitle>{t('workspace.renameTitle')}</SheetTitle>
        <SheetDescription className="sr-only">{board?.title}</SheetDescription>
        {board ? (
          <RenameForm key={board.id} board={board} onClose={onClose} onSave={onSave} />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function RenameForm({
  board,
  onClose,
  onSave,
}: {
  board: WhiteboardRow;
  onClose: () => void;
  onSave: (board: WhiteboardRow, title: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(board.title);
  const submit = async (e: SyntheticEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onSave(board, title.trim());
  };
  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
      <TextField
        label={t('workspace.nameLabel')}
        value={title}
        maxLength={TITLE_MAX}
        autoFocus
        onChange={(e) => setTitle(e.target.value)}
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          {t('workspace.cancel')}
        </Button>
        <Button type="submit" disabled={!title.trim()}>
          {t('workspace.save')}
        </Button>
      </div>
    </form>
  );
}
