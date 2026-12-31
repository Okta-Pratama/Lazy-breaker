import type { ProductivitySettings, RowOf } from '@lazy-breaker/core';
import { Button, Section } from '@lazy-breaker/ui';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SelectRow } from '@/shared/SettingRows';
import { useSaveProductivity } from '../lib/settings';
import { countingOf } from '../lib/counting';
import { ActivityIcon } from './ActivityIcon';
import { TypeSheet, type TypeEdit } from './TypeSheet';

/** Jenis kegiatan yang bisa dicatat (05 §4). Hanya yang tidak dihitung penuh yang diberi keterangan. */
export function ActivityTypes({
  settings,
  types,
  all,
}: {
  settings: ProductivitySettings;
  types: RowOf<'activity_types'>[];
  /** Termasuk yang sudah dihapus. */
  all: RowOf<'activity_types'>[];
}) {
  const { t } = useTranslation();
  const save = useSaveProductivity();
  // Jenis yang sudah dihapus tampil sebagai "Tidak dicatat": waktunya memang tidak dicatat lagi.
  const boardType = types.find((type) => type.slug === settings.workspaceCountsAs)?.slug ?? '';
  const [editing, setEditing] = useState<TypeEdit | null>(null);
  return (
    <Section
      id="type-settings"
      title={t('focus.settings.typesTitle')}
      action={
        <Button variant="ghost" className="-my-2 -mr-3" onClick={() => setEditing('new')}>
          <Plus aria-hidden="true" strokeWidth={1.75} />
          {t('focus.settings.addType')}
        </Button>
      }
    >
      <ul className="flex flex-wrap gap-2 border-t py-4">
        {types.map((type) => {
          const counting = countingOf(type);
          return (
            <li key={type.id} className="max-w-full">
              <button
                type="button"
                className="flex min-h-11 max-w-full items-center gap-2 rounded-md border border-input px-3.5 py-2 text-left text-sm font-medium outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => setEditing(type)}
              >
                <ActivityIcon
                  icon={type.icon}
                  color={type.color}
                  className="size-[18px] shrink-0"
                />
                <span className="min-w-0 wrap-break-word">{type.name}</span>{' '}
                {counting === 1 ? null : (
                  <span className="font-normal text-muted-foreground">
                    {counting === null
                      ? t('focus.settings.countNone')
                      : t('focus.settings.countedAs', { percent: Math.round(counting * 100) })}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <ul className="border-t">
        <SelectRow
          label={t('focus.settings.board')}
          note={t('focus.settings.boardNote')}
          value={boardType}
          onChange={(value) => save({ workspaceCountsAs: value || null })}
        >
          <option value="">{t('focus.settings.boardOff')}</option>
          {types.map((type) => (
            <option key={type.id} value={type.slug}>
              {type.name}
            </option>
          ))}
        </SelectRow>
      </ul>
      <TypeSheet editing={editing} all={all} onClose={() => setEditing(null)} />
    </Section>
  );
}
