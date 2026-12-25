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
import { SheetActions } from '@/shared/SheetActions';

interface BoardCreateSheetProps {
  open: boolean;
  onClose: () => void;
  onCreate: (title: string) => Promise<void>;
}

/** Papan baru: cukup namanya, tiga kolomnya sudah disiapkan. */
export function BoardCreateSheet(props: BoardCreateSheetProps) {
  const { t } = useTranslation();
  return (
    <Sheet open={props.open} onOpenChange={(next) => (next ? undefined : props.onClose())}>
      <SheetContent>
        <SheetTitle>{t('focus.newBoard')}</SheetTitle>
        <SheetDescription>{t('focus.newBoardHint')}</SheetDescription>
        {props.open ? <CreateForm {...props} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function CreateForm({ onClose, onCreate }: BoardCreateSheetProps) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = (e: SyntheticEvent) => {
    e.preventDefault();
    const title = name.trim();
    setMissing(title === '');
    if (title === '') return;
    setBusy(true);
    void onCreate(title).finally(() => setBusy(false));
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <TextField
        label={t('focus.boardName')}
        placeholder={t('focus.boardNameExample')}
        value={name}
        maxLength={80}
        autoFocus
        error={missing ? t('focus.board.nameMissing') : null}
        onChange={(e) => {
          setName(e.target.value);
          setMissing(false);
        }}
      />
      <SheetActions>
        <Button type="button" variant="outline" onClick={onClose}>
          {t('focus.cancel')}
        </Button>
        <Button type="submit" disabled={busy}>
          {t('focus.create')}
        </Button>
      </SheetActions>
    </form>
  );
}
