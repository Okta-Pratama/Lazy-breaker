import type { ChecklistItem } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { addItem } from '../lib/card-draft';
import { AddRow } from './AddRow';

/** Langkah-langkah kecil di dalam satu tugas. */
export function CardChecklist({
  items,
  draft,
  onChange,
  onDraft,
}: {
  items: ChecklistItem[];
  /** Butir yang sedang diketik. */
  draft: string;
  onChange: (items: ChecklistItem[]) => void;
  onDraft: (text: string) => void;
}) {
  const { t } = useTranslation();
  const done = items.filter((item) => item.done).length;
  return (
    <fieldset className="flex flex-col">
      <legend className="mb-2 flex w-full items-baseline justify-between gap-4 text-sm font-medium">
        {t('focus.card.checklist')}
        {items.length > 0 ? (
          <span className="font-normal text-muted-foreground tabular-nums">
            {t('focus.card.checklistProgress', { done, total: items.length })}
          </span>
        ) : null}
      </legend>
      {items.length > 0 ? (
        <ul className="mb-2 flex flex-col">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-2">
              <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 py-2 text-sm">
                <input
                  type="checkbox"
                  className="size-5 shrink-0"
                  checked={item.done}
                  onChange={(e) =>
                    onChange(
                      items.map((i) => (i.id === item.id ? { ...i, done: e.target.checked } : i)),
                    )
                  }
                />
                <span
                  className={
                    item.done
                      ? 'min-w-0 break-words text-muted-foreground line-through'
                      : 'min-w-0 break-words'
                  }
                >
                  {item.text}
                </span>
              </label>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="-mr-3 text-muted-foreground"
                aria-label={t('focus.card.checklistRemove', { text: item.text })}
                onClick={() => onChange(items.filter((i) => i.id !== item.id))}
              >
                <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      <AddRow
        label={t('focus.card.checklistItem')}
        placeholder={t('focus.card.checklistExample')}
        value={draft}
        maxLength={200}
        onChange={onDraft}
        onAdd={() => {
          onChange(addItem(items, draft, new Date()));
          onDraft('');
        }}
      />
    </fieldset>
  );
}
