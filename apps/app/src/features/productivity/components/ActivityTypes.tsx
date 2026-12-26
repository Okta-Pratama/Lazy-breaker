import type { RowOf } from '@lazy-breaker/core';
import { Button, cn, ListRow, ROW_LINK_CLASS, Section } from '@lazy-breaker/ui';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { countingOf } from '../lib/counting';
import { ActivityIcon } from './ActivityIcon';
import { TypeSheet, type TypeEdit } from './TypeSheet';
import { RowArrow } from '@/shared/RowArrow';

/** Jenis kegiatan yang bisa dicatat (05 §4). Hanya yang tidak dihitung penuh yang diberi keterangan. */
export function ActivityTypes({
  types,
  all,
}: {
  types: RowOf<'activity_types'>[];
  /** Termasuk yang sudah dihapus. */
  all: RowOf<'activity_types'>[];
}) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState<TypeEdit | null>(null);
  return (
    <Section
      id="type-settings"
      title={t('focus.settings.typesTitle')}
      action={
        <Button variant="outline" onClick={() => setEditing('new')}>
          <Plus aria-hidden="true" strokeWidth={1.75} />
          {t('focus.settings.addType')}
        </Button>
      }
    >
      <ul className="divide-y border-t">
        {types.map((type) => {
          const counting = countingOf(type);
          return (
            <ListRow
              key={type.id}
              title={
                <span className="flex items-start gap-3">
                  <ActivityIcon
                    icon={type.icon}
                    color={type.color}
                    className="mt-0.5 size-[18px] shrink-0"
                  />
                  <button
                    type="button"
                    className={cn('min-w-0 text-left wrap-break-word', ROW_LINK_CLASS)}
                    onClick={() => setEditing(type)}
                  >
                    {type.name}
                  </button>
                </span>
              }
              note={
                counting === 1 ? undefined : (
                  <span className="block pl-[30px]">
                    {counting === null
                      ? t('focus.settings.countNone')
                      : t('focus.settings.countedAs', { percent: Math.round(counting * 100) })}
                  </span>
                )
              }
              control={<RowArrow />}
            />
          );
        })}
      </ul>
      <TypeSheet editing={editing} all={all} onClose={() => setEditing(null)} />
    </Section>
  );
}
