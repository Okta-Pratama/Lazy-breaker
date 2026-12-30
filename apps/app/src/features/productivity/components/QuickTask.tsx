import { quickDue, type DayOptions, type QuickDue } from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import { useId, useRef, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { SelectField } from '@/shared/SelectField';
import type { NewTask } from '../lib/add-quick-task';
import { formatDueParts } from '../lib/format';
import { useNow } from '../lib/use-now';

/** Satu baris untuk menulis tugas baru. Di HP tenggatnya baru ditanyakan setelah ada isinya. */
export function QuickTask({
  options,
  onAdd,
  initialDue = 'none',
  stacked = false,
}: {
  options: DayOptions;
  onAdd: (task: NewTask) => Promise<void>;
  initialDue?: QuickDue;
  /** Di lembar yang sempit: tenggatnya selalu terlihat, di bawah tulisannya. */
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

  return (
    <form onSubmit={(e) => void submit(e)} className="min-w-0 flex-[1_1_100%] lg:flex-1">
      <div className={cn('flex flex-wrap gap-2', !stacked && 'lg:flex-nowrap')}>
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
            'flex gap-2',
            stacked ? 'order-last w-full' : 'max-lg:order-last max-lg:w-full',
            !stacked && title.trim() === '' && 'max-lg:hidden',
          )}
        >
          <SelectField
            className={cn('min-w-0 flex-1', !stacked && 'lg:w-44')}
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
