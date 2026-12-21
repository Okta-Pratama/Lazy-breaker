import {
  validateManualEntry,
  zonedDateTimeToInstant,
  type DayOptions,
  type RowOf,
} from '@lazy-breaker/core';
import {
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  TextField,
} from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toDateTimeInput } from '../lib/format';

export interface ManualInput {
  activityTypeId: string;
  startedAt: Date;
  durationMinutes: number;
  note: string | null;
}

/** Catat manual (05 §3): "Olahraga 45 menit tadi pagi". */
export function ManualSheet({
  open,
  types,
  options,
  capMinutes,
  onClose,
  onSave,
}: {
  open: boolean;
  types: RowOf<'activity_types'>[];
  options: DayOptions;
  capMinutes: number;
  onClose: () => void;
  onSave: (input: ManualInput) => Promise<void>;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onOpenChange={(o) => (o ? undefined : onClose())}>
      <SheetContent className="mx-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto">
        <SheetTitle>{t('focus.manual.title')}</SheetTitle>
        <SheetDescription>{t('focus.manual.capHint', { cap: capMinutes })}</SheetDescription>
        {open ? <ManualForm types={types} options={options} onSave={onSave} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function ManualForm({
  types,
  options,
  onSave,
}: {
  types: RowOf<'activity_types'>[];
  options: DayOptions;
  onSave: (input: ManualInput) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [defaults] = useState(() => {
    const [day = '', clock = ''] = toDateTimeInput(
      new Date(Date.now() - 3_600_000).toISOString(),
      options.timeZone,
    ).split('T');
    return { day, clock };
  });
  const [typeId, setTypeId] = useState(
    types.find((x) => x.is_productive)?.id ?? types[0]?.id ?? '',
  );
  const [day, setDay] = useState(defaults.day);
  const [clock, setClock] = useState(defaults.clock);
  const [duration, setDuration] = useState('30');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="flex flex-col gap-4 py-2"
      onSubmit={(e) => {
        e.preventDefault();
        let startedAt: Date;
        try {
          startedAt = zonedDateTimeToInstant(day, clock, options.timeZone);
        } catch {
          setError('invalid');
          return;
        }
        const durationMinutes = Number(duration);
        const check = validateManualEntry({ startedAt, durationMinutes, now: new Date() });
        if (!check.ok) {
          setError(check.error);
          return;
        }
        setError(null);
        setBusy(true);
        void onSave({
          activityTypeId: typeId,
          startedAt,
          durationMinutes,
          note: note.trim() || null,
        }).finally(() => setBusy(false));
      }}
    >
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t('focus.timer.type')}
        <select
          value={typeId}
          onChange={(e) => setTypeId(e.target.value)}
          className="h-11 rounded-md border border-input bg-card px-3 text-base font-normal outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm"
        >
          {types.map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label={t('focus.manual.date')}
          type="date"
          value={day}
          onChange={(e) => setDay(e.target.value)}
        />
        <TextField
          label={t('focus.manual.start')}
          type="time"
          value={clock}
          onChange={(e) => setClock(e.target.value)}
        />
      </div>
      <TextField
        label={t('focus.manual.duration')}
        type="number"
        inputMode="numeric"
        min={1}
        max={720}
        value={duration}
        onChange={(e) => setDuration(e.target.value)}
      />
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t('focus.timer.note')}
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          maxLength={1000}
          className="rounded-md border border-input bg-card p-3 text-base font-normal outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm"
        />
      </label>
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t(`focus.manual.errors.${error}`)}
        </p>
      ) : null}
      <Button type="submit" disabled={busy || !typeId}>
        {t('focus.save')}
      </Button>
    </form>
  );
}
