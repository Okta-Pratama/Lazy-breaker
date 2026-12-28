import { newId, type Checklist } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { CheckSquare, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { addItem } from '../lib/card-draft';
import { AddRow } from './AddRow';

/** Beberapa checklist dalam satu tugas, masing-masing dengan judul dan kemajuannya (About #250). */
export function CardChecklists({
  lists,
  drafts,
  readOnly,
  onChange,
  onDrafts,
}: {
  lists: Checklist[];
  /** Butir yang sedang diketik, per checklist. */
  drafts: Record<string, string>;
  readOnly: boolean;
  onChange: (lists: Checklist[]) => void;
  onDrafts: (drafts: Record<string, string>) => void;
}) {
  const { t } = useTranslation();
  const [added, setAdded] = useState<string | null>(null);
  if (readOnly && lists.length === 0) return null;
  return (
    <div className="flex flex-col gap-6">
      {lists.map((list) => (
        <ChecklistBlock
          key={list.id}
          list={list}
          draft={drafts[list.id] ?? ''}
          readOnly={readOnly}
          naming={list.id === added}
          onChange={(next) => onChange(lists.map((l) => (l.id === list.id ? next : l)))}
          onDraft={(text) => onDrafts({ ...drafts, [list.id]: text })}
          onDelete={() => onChange(lists.filter((l) => l.id !== list.id))}
        />
      ))}
      {readOnly ? null : (
        <Button
          type="button"
          variant="outline"
          className="self-start"
          onClick={() => {
            const id = newId(Date.now());
            setAdded(id);
            onChange([...lists, { id, title: t('focus.card.checklist'), items: [] }]);
          }}
        >
          <CheckSquare aria-hidden="true" strokeWidth={1.75} />
          {t('focus.card.checklistAdd')}
        </Button>
      )}
    </div>
  );
}

function ChecklistBlock({
  list,
  draft,
  readOnly,
  naming,
  onChange,
  onDraft,
  onDelete,
}: {
  list: Checklist;
  draft: string;
  readOnly: boolean;
  /** Baru dibuat: judulnya langsung terpilih supaya tinggal diketik. */
  naming: boolean;
  onChange: (list: Checklist) => void;
  onDraft: (text: string) => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const [hideDone, setHideDone] = useState(false);
  const { items } = list;
  const name = list.title.trim() || t('focus.card.checklist');
  const done = items.filter((item) => item.done).length;
  const percent = items.length === 0 ? 0 : Math.round((done / items.length) * 100);
  const shown = hideDone ? items.filter((item) => !item.done) : items;
  return (
    <div role="group" aria-label={name} className="flex flex-col gap-1">
      <div className="flex items-center gap-1">
        <input
          aria-label={t('focus.card.checklistTitle')}
          placeholder={t('focus.card.checklist')}
          value={list.title}
          maxLength={200}
          readOnly={readOnly}
          enterKeyHint="done"
          // Tombol "Tambah checklist" baru saja ditekan, jadi pindah ke judulnya memang diharapkan.
          autoFocus={naming}
          onFocus={(e) => {
            if (naming) e.currentTarget.select();
          }}
          onChange={(e) => onChange({ ...list, title: e.target.value })}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            e.currentTarget.blur();
          }}
          className="-ml-2 h-11 min-w-0 flex-1 truncate rounded-md border border-transparent bg-transparent px-2 text-base font-medium outline-none placeholder:text-foreground hover:border-input focus-visible:border-ring sm:text-sm"
        />
        {readOnly ? null : (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="-mr-3 text-muted-foreground"
            aria-label={t('focus.card.checklistDelete', { title: name })}
            onClick={onDelete}
          >
            <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </Button>
        )}
      </div>
      {items.length > 0 ? (
        <div className="flex items-center gap-3 text-xs text-muted-foreground tabular-nums">
          <span className="w-8">{percent}%</span>
          <div
            role="progressbar"
            aria-label={name}
            aria-valuenow={percent}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary"
          >
            <div
              className="h-full rounded-full bg-sky transition-[width] duration-300 ease-out"
              style={{ width: `${String(percent)}%` }}
            />
          </div>
        </div>
      ) : null}
      {shown.length > 0 ? (
        <ul className="flex flex-col">
          {shown.map((item) => (
            <li key={item.id} className="flex items-center gap-2">
              <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 py-2 text-sm">
                <input
                  type="checkbox"
                  className="size-5 shrink-0"
                  checked={item.done}
                  onChange={(e) =>
                    onChange({
                      ...list,
                      items: items.map((i) =>
                        i.id === item.id ? { ...i, done: e.target.checked } : i,
                      ),
                    })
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
              {readOnly ? null : (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="-mr-3 text-muted-foreground"
                  aria-label={t('focus.card.checklistRemove', { text: item.text })}
                  onClick={() =>
                    onChange({ ...list, items: items.filter((i) => i.id !== item.id) })
                  }
                >
                  <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {done > 0 ? (
        <Button
          type="button"
          variant="link"
          size="link"
          className="self-start"
          onClick={() => setHideDone((hidden) => !hidden)}
        >
          {t(hideDone ? 'focus.card.checklistShow' : 'focus.card.checklistHide', { done })}
        </Button>
      ) : null}
      {readOnly ? null : (
        <AddRow
          label={t('focus.card.checklistItem')}
          placeholder={t('focus.card.checklistExample')}
          value={draft}
          maxLength={200}
          onChange={onDraft}
          onAdd={() => {
            onChange(addItem(list, draft, new Date()));
            onDraft('');
          }}
        />
      )}
    </div>
  );
}
