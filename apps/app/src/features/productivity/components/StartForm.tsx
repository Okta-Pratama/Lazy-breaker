import type { RowOf } from '@lazy-breaker/core';
import { Button, TextField } from '@lazy-breaker/ui';
import { Play } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { SelectField } from '@/shared/SelectField';
import { useTimerStore } from '../lib/timer-store';
import { BreakSwitch } from './BreakSwitch';

/** Tulis yang sedang dikerjakan, pilih jenisnya, lalu Mulai. `typeId`: jenis yang terakhir dipakai. */
export function StartForm({ types, typeId }: { types: RowOf<'activity_types'>[]; typeId: string }) {
  const { t } = useTranslation();
  const requestStart = useTimerStore((s) => s.requestStart);
  const [note, setNote] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const chosen = picked ?? typeId;

  const submit = (e: SyntheticEvent) => {
    e.preventDefault();
    requestStart({
      cardId: null,
      activityTypeId: chosen,
      spaceId: null,
      immediate: true,
      note: note.trim() || null,
    });
    setNote('');
  };

  return (
    <form onSubmit={submit} aria-label={t('focus.log.quickStart')} className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <TextField
          className="min-w-0 sm:flex-1"
          label={t('focus.log.whatLabel')}
          placeholder={t('focus.log.whatPlaceholder')}
          value={note}
          maxLength={500}
          onChange={(e) => setNote(e.target.value)}
        />
        <div className="flex flex-wrap items-end gap-4">
          <SelectField
            className="flex-[1_1_8rem] sm:w-40 sm:flex-none"
            label={t('focus.timer.type')}
            value={chosen}
            onChange={setPicked}
          >
            {types.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </SelectField>
          <Button type="submit" className="flex-[1_1_8rem] sm:flex-none" disabled={!chosen}>
            <Play aria-hidden="true" strokeWidth={1.75} />
            {t('focus.timer.go')}
          </Button>
        </div>
      </div>
      <BreakSwitch />
    </form>
  );
}
