import { Button, TextField } from '@lazy-breaker/ui';
import { Plus } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';

/** Di ujung kolom terakhir, tempat kolom barunya nanti muncul. Di layar lebar cukup tanda tambah. */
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
        aria-label={t('focus.board.addColumn')}
        title={t('focus.board.addColumn')}
        className="justify-start self-start px-3 font-normal text-muted-foreground max-sm:-ml-1 sm:size-11 sm:shrink-0 sm:justify-center sm:px-0"
        onClick={() => setOpen(true)}
      >
        <Plus aria-hidden="true" strokeWidth={1.75} />
        <span className="sm:hidden">{t('focus.board.addColumn')}</span>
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
    <form onSubmit={submit} className="flex shrink-0 flex-col gap-4 pt-2.5 sm:w-64">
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
