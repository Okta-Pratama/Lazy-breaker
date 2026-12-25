import { quickDue, type DayOptions, type QuickDue, type RowOf } from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import { useId, useRef, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { SelectField } from '@/shared/SelectField';
import { formatDueParts } from '../lib/format';
import { useNow } from '../lib/use-now';

export interface NewTask {
  title: string;
  dueAt: string | null;
  /** `null` = belum ada papan sama sekali. */
  boardId: string | null;
}

/** Satu baris untuk menulis tugas baru. Tenggat dan papannya baru ditanyakan setelah ada isinya. */
export function QuickTask({
  boards,
  boardId,
  options,
  onAdd,
}: {
  boards: RowOf<'boards'>[];
  /** Papan yang terakhir dipakai. */
  boardId: string | null;
  options: DayOptions;
  onAdd: (task: NewTask) => Promise<void>;
}) {
  const { t, i18n } = useTranslation();
  const now = useNow();
  const input = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const [title, setTitle] = useState('');
  const [due, setDue] = useState<QuickDue>('none');
  const [picked, setPicked] = useState<string | null>(null);
  const [error, setError] = useState<'empty' | 'failed' | null>(null);
  const [busy, setBusy] = useState(false);
  const chosen = boards.some((b) => b.id === picked) ? picked : boardId;

  const sunday = quickDue('week', now, options);
  const parts = sunday ? formatDueParts(sunday, options.timeZone, i18n.language) : null;

  const submit = async (e: SyntheticEvent) => {
    e.preventDefault();
    if (busy) return;
    const text = title.trim();
    input.current?.focus();
    if (!text) {
      setError('empty');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onAdd({ title: text, dueAt: quickDue(due, new Date(), options), boardId: chosen });
      setTitle('');
      // Di HP pilihannya tersembunyi lagi; tenggat yang tertinggal akan menempel di tugas berikutnya.
      setDue('none');
    } catch (cause) {
      console.error('Tugas gagal ditambah', cause);
      setError('failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="mb-2">
      <div className="flex flex-wrap gap-2 lg:flex-nowrap">
        <input
          ref={input}
          aria-label={t('focus.quick.label')}
          aria-invalid={error === 'empty' || undefined}
          aria-describedby={error ? errorId : undefined}
          placeholder={t('focus.quick.placeholder')}
          value={title}
          maxLength={200}
          enterKeyHint="done"
          onChange={(e) => {
            setTitle(e.target.value);
            setError(null);
          }}
          className="h-11 min-w-0 flex-[1_1_10rem] rounded-md border border-input bg-card px-3.5 text-base transition-[border-color,box-shadow] duration-150 outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm"
        />
        <div
          className={cn(
            'flex gap-2 max-lg:order-last max-lg:w-full',
            title.trim() === '' && 'max-lg:hidden',
          )}
        >
          <SelectField
            className="min-w-0 flex-1 lg:w-44"
            label={t('focus.quick.due')}
            hideLabel
            value={due}
            onChange={(value) => setDue(value as QuickDue)}
          >
            <option value="none">{t('focus.quick.noDue')}</option>
            <option value="today">{t('focus.due.today')}</option>
            <option value="tomorrow">{t('focus.due.tomorrow')}</option>
            {parts && sunday !== quickDue('tomorrow', now, options) ? (
              <option value="week">{`${parts.weekdayName}, ${parts.date}`}</option>
            ) : null}
          </SelectField>
          {boards.length > 1 ? (
            <SelectField
              className="min-w-0 flex-1 lg:w-40"
              label={t('focus.quick.board')}
              hideLabel
              value={chosen ?? ''}
              onChange={setPicked}
            >
              {boards.map((board) => (
                <option key={board.id} value={board.id}>
                  {board.title}
                </option>
              ))}
            </SelectField>
          ) : null}
        </div>
        <Button type="submit" disabled={busy}>
          {t('focus.quick.add')}
        </Button>
      </div>
      {error ? (
        <p id={errorId} role="alert" className="mt-2 text-sm font-medium text-destructive">
          {t(`focus.quick.${error}`)}
        </p>
      ) : null}
    </form>
  );
}
