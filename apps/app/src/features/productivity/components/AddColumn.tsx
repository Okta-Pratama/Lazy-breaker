import { Button, TextField } from '@lazy-breaker/ui';
import { Plus } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';

/** Di samping kolom terakhir, tempat kolom barunya nanti muncul. */
export function AddColumn({ onAdd }: { onAdd: (title: string) => Promise<void> }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [missing, setMissing] = useState(false);

  const close = () => {
    setOpen(false);
    setTitle('');
    setMissing(false);
  };

  if (!open) {
    return (
      <Button
        variant="ghost"
        className="h-12 w-[85vw] max-w-80 shrink-0 snap-start justify-start rounded-lg bg-secondary/40 px-4 text-muted-foreground hover:text-foreground sm:w-72"
        onClick={() => setOpen(true)}
      >
        <Plus aria-hidden="true" strokeWidth={1.75} />
        {t('focus.board.addColumn')}
      </Button>
    );
  }
  const submit = (e: SyntheticEvent) => {
    e.preventDefault();
    const name = title.trim();
    setMissing(name === '');
    if (name) void onAdd(name).then(close);
  };
  return (
    <form
      onSubmit={submit}
      className="flex w-72 shrink-0 snap-start flex-col gap-4 rounded-lg border p-4"
    >
      <TextField
        label={t('focus.board.columnName')}
        value={title}
        maxLength={60}
        autoFocus
        error={missing ? t('focus.board.columnMissing') : null}
        onChange={(e) => {
          setTitle(e.target.value);
          setMissing(false);
        }}
      />
      <div className="flex justify-end gap-4">
        <Button type="button" variant="outline" onClick={close}>
          {t('focus.cancel')}
        </Button>
        <Button type="submit">{t('focus.quick.add')}</Button>
      </div>
    </form>
  );
}
