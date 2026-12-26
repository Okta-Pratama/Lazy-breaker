import type { RowOf } from '@lazy-breaker/core';
import { TextField } from '@lazy-breaker/ui';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { SelectField } from '@/shared/SelectField';
import { TextAreaField } from '@/shared/TextAreaField';
import type { LogDraft } from '../lib/log-draft';

/** Isian catatan waktu yang sudah lewat: apa, jenisnya, lalu kapan. */
export function LogFields({
  draft,
  onChange,
  types,
  label,
  length,
  error,
  running = false,
}: {
  draft: LogDraft;
  onChange: (draft: LogDraft) => void;
  types: RowOf<'activity_types'>[];
  /** Nama isian pertama: "Tadi mengerjakan apa?", atau "Catatan" untuk tugas yang sudah bernama. */
  label: string;
  /** Lamanya, di bawah kedua jam. */
  length: string | null;
  error: string | null;
  /** Masih berjalan: jamnya milik timer. */
  running?: boolean;
}) {
  const { t } = useTranslation();
  const lengthId = useId();
  const set = (patch: Partial<LogDraft>) => onChange({ ...draft, ...patch });
  return (
    <>
      <TextAreaField
        label={label}
        placeholder={t('focus.log.whatPlaceholder')}
        value={draft.note}
        maxLength={1000}
        onChange={(e) => set({ note: e.target.value })}
      />
      <div className="grid items-start gap-4 min-[360px]:grid-cols-2">
        <SelectField
          label={t('focus.timer.type')}
          value={draft.typeId}
          onChange={(typeId) => set({ typeId })}
        >
          {types.map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </SelectField>
        {running ? null : (
          <TextField
            label={t('focus.manual.date')}
            type="date"
            value={draft.day}
            onChange={(e) => set({ day: e.target.value })}
          />
        )}
      </div>
      {running ? (
        <p className="text-sm text-muted-foreground">{t('focus.log.runningHint')}</p>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="grid items-start gap-4 min-[360px]:grid-cols-2">
            <TextField
              label={t('focus.manual.start')}
              type="time"
              value={draft.start}
              aria-describedby={lengthId}
              onChange={(e) => set({ start: e.target.value })}
            />
            <TextField
              label={t('focus.log.end')}
              type="time"
              value={draft.end}
              aria-describedby={lengthId}
              onChange={(e) => set({ end: e.target.value })}
            />
          </div>
          {error ? (
            <p id={lengthId} role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          ) : (
            <p id={lengthId} className="text-sm text-muted-foreground">
              {length}
            </p>
          )}
        </div>
      )}
    </>
  );
}
