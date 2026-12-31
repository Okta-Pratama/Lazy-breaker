import { quickDue, type DayOptions, type QuickDue } from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import { CalendarDays, Plus } from 'lucide-react';
import { useId, useRef, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { SelectField } from '@/shared/SelectField';
import type { NewTask } from '../lib/add-quick-task';
import { formatDueParts } from '../lib/format';
import { useNow } from '../lib/use-now';

/** Satu baris untuk menulis tugas baru, dengan tenggatnya di ujung kanan. */
export function QuickTask({
  options,
  onAdd,
  initialDue = 'none',
  stacked = false,
}: {
  options: DayOptions;
  onAdd: (task: NewTask) => Promise<void>;
  initialDue?: QuickDue;
  /** Di lembar yang sempit: isian berkotak, dengan tenggat di bawah tulisannya. */
  stacked?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const now = useNow();
  const input = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const [title, setTitle] = useState('');
  const [due, setDue] = useState<QuickDue>(initialDue);
  const [error, setError] = useState<'empty' | 'failed' | null>(null);
  const [busy, setBusy] = useState(false);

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
      await onAdd({ title: text, dueAt: quickDue(due, new Date(), options) });
      setTitle('');
      // Di HP pilihannya tersembunyi lagi; tenggat yang tertinggal akan menempel di tugas berikutnya.
      setDue(initialDue);
    } catch (cause) {
      console.error('Tugas gagal ditambah', cause);
      setError('failed');
    } finally {
      setBusy(false);
    }
  };

  const dueOptions = (
    <>
      <option value="none">{t('focus.quick.noDue')}</option>
      <option value="today">{t('focus.due.today')}</option>
      <option value="tomorrow">{t('focus.due.tomorrow')}</option>
      {parts && sunday !== quickDue('tomorrow', now, options) ? (
        <option value="week">{`${parts.weekdayName}, ${parts.date}`}</option>
      ) : null}
    </>
  );
  const chosen =
    due === 'none' ? null : due === 'week' ? (parts?.weekdayName ?? null) : t(`focus.due.${due}`);

  return (
    <form onSubmit={(e) => void submit(e)} className="min-w-0 flex-1">
      <div className={cn('flex items-center gap-2', stacked && 'flex-wrap')}>
        {stacked ? null : (
          <Plus aria-hidden="true" className="size-5 shrink-0 text-sky" strokeWidth={1.75} />
        )}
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
          className={cn(
            'h-11 min-w-0 text-base outline-none placeholder:text-muted-foreground',
            stacked
              ? 'flex-[1_1_10rem] rounded-md border border-input bg-card px-3.5 transition-[border-color,box-shadow] duration-150 focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm'
              : 'flex-1 bg-transparent px-1',
          )}
        />
        {stacked ? (
          <SelectField
            className="order-last w-full"
            label={t('focus.quick.due')}
            hideLabel
            value={due}
            onChange={(value) => setDue(value as QuickDue)}
          >
            {dueOptions}
          </SelectField>
        ) : (
          // Pilihannya milik sistem, tetapi yang terlihat hanya ikon dan namanya.
          <label className="relative flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-md px-2 max-[359px]:min-w-9 max-[359px]:px-1 text-sm text-muted-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring">
            <CalendarDays
              aria-hidden="true"
              className={cn('size-[1.125rem]', chosen && 'text-sky')}
              strokeWidth={1.75}
            />
            <span aria-hidden="true" className={chosen ? 'text-foreground' : 'max-sm:hidden'}>
              {chosen ?? t('focus.quick.due')}
            </span>
            <select
              aria-label={t('focus.quick.due')}
              value={due}
              onChange={(e) => setDue(e.target.value as QuickDue)}
              className="absolute inset-0 size-full cursor-pointer text-base opacity-0"
            >
              {dueOptions}
            </select>
          </label>
        )}
        <Button
          type="submit"
          disabled={busy}
          // Muncul begitu ada isinya; sebelum itu Enter tetap menjelaskan apa yang kurang.
          className={cn(!stacked && title.trim() === '' && 'hidden')}
        >
          {t('focus.quick.add')}
        </Button>
      </div>
      {error ? (
        <p id={errorId} role="alert" className="mb-2 text-sm font-medium text-destructive">
          {t(`focus.quick.${error}`)}
        </p>
      ) : null}
    </form>
  );
}
