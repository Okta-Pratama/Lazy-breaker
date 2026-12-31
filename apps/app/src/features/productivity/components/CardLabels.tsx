import { Button } from '@lazy-breaker/ui';
import { Plus, Tag, X } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ToggleChip } from '@/shared/ToggleChip';
import { addLabels } from '../lib/card-draft';
import { AddRow } from './AddRow';

/**
 * Baris label tugas: yang terpasang langsung terlihat, dan "+" membuka label yang sudah dipakai di
 * papan ini serta isian untuk yang baru.
 */
export function CardLabels({
  known,
  labels,
  draft,
  readOnly,
  onChange,
  onDraft,
}: {
  /** Semua label di papan ini. */
  known: string[];
  labels: string[];
  /** Label baru yang sedang diketik. */
  draft: string;
  readOnly: boolean;
  onChange: (labels: string[]) => void;
  onDraft: (text: string) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const [open, setOpen] = useState(false);
  // Label baru yang dilepas lagi tetap bisa dipilih selama lembarnya terbuka.
  const [added, setAdded] = useState(labels);
  const options = [...new Set([...known, ...added, ...labels])].sort((a, b) => a.localeCompare(b));
  if (readOnly && labels.length === 0) return null;
  return (
    <li className="py-4 lg:py-3">
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
        <Tag
          aria-hidden="true"
          className="size-5 shrink-0 text-muted-foreground"
          strokeWidth={1.75}
        />
        <span className="leading-snug font-medium">{t('focus.card.labels')}</span>
        <div className="-my-2 ml-auto flex min-h-11 min-w-0 flex-wrap items-center justify-end gap-1.5">
          {open
            ? null
            : labels.map((label) => (
                <span
                  key={label}
                  className="max-w-full rounded-sm bg-accent px-2 py-0.5 text-sm wrap-break-word text-accent-foreground"
                >
                  {label}
                </span>
              ))}
          {readOnly ? null : (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="-mr-2 text-muted-foreground"
              aria-expanded={open}
              aria-controls={id}
              aria-label={t(open ? 'focus.card.labelsClose' : 'focus.card.labelsPick')}
              onClick={() => setOpen(!open)}
            >
              {open ? (
                <X aria-hidden="true" strokeWidth={1.75} />
              ) : (
                <Plus aria-hidden="true" strokeWidth={1.75} />
              )}
            </Button>
          )}
        </div>
      </div>
      {open ? (
        <div id={id} role="group" aria-label={t('focus.card.labels')} className="pt-3">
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
        </div>
      ) : null}
    </li>
  );
}
