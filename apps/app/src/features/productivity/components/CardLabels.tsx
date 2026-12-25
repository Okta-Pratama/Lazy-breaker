import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ToggleChip } from '@/shared/ToggleChip';
import { addLabels } from '../lib/card-draft';
import { AddRow } from './AddRow';

/** Label tugas: pilih yang sudah dipakai di papan ini, atau tulis yang baru. */
export function CardLabels({
  known,
  labels,
  draft,
  onChange,
  onDraft,
}: {
  /** Semua label di papan ini. */
  known: string[];
  labels: string[];
  /** Label baru yang sedang diketik. */
  draft: string;
  onChange: (labels: string[]) => void;
  onDraft: (text: string) => void;
}) {
  const { t } = useTranslation();
  // Label baru yang dilepas lagi tetap bisa dipilih selama lembarnya terbuka.
  const [added, setAdded] = useState(labels);
  const options = [...new Set([...known, ...added, ...labels])].sort((a, b) => a.localeCompare(b));
  return (
    <fieldset className="flex flex-col">
      <legend className="mb-2 text-sm font-medium">{t('focus.card.labels')}</legend>
      {options.length > 0 ? (
        <div className="mb-2 flex flex-wrap gap-2">
          {options.map((label) => (
            <ToggleChip
              key={label}
              checked={labels.includes(label)}
              onChange={(on) =>
                onChange(on ? [...labels, label] : labels.filter((l) => l !== label))
              }
            >
              {label}
            </ToggleChip>
          ))}
        </div>
      ) : null}
      <AddRow
        label={t('focus.card.labelNew')}
        placeholder={t('focus.card.labelExample')}
        value={draft}
        maxLength={200}
        onChange={onDraft}
        onAdd={() => {
          const next = addLabels(labels, draft);
          setAdded((before) => [...before, ...next]);
          onChange(next);
          onDraft('');
        }}
      />
    </fieldset>
  );
}
