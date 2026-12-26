import type { AutoSilenceSettings, RowOf } from '@lazy-breaker/core';
import { Button, SheetDescription } from '@lazy-breaker/ui';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { describeWhen } from '@/features/schedule';
import { SearchField } from '@/shared/ListControls';
import { categoryName, type SilenceChoice } from '../lib/silence';

/** Sampai sebanyak ini daftarnya terbaca sekali lihat, jadi kotak cari hanya menambah isian. */
const SEARCH_FROM = 8;

function toggled(set: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(set);
  if (!next.delete(id)) next.add(id);
  return next;
}

/** Centang kategori dan jadwal apa saja yang disenyapkan. Baru berlaku setelah "Simpan". */
export function SilencePicker({
  settings,
  events,
  upcoming,
  choices,
  onSave,
}: {
  settings: AutoSilenceSettings;
  /** Semua jadwal, termasuk yang sudah lewat: pilihannya ikut disimpan walau tidak ditampilkan. */
  events: readonly RowOf<'events'>[];
  upcoming: readonly RowOf<'events'>[];
  choices: readonly SilenceChoice[];
  onSave: (categories: ReadonlySet<string>, eventIds: ReadonlySet<string>) => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const [categories, setCategories] = useState<ReadonlySet<string>>(
    () => new Set(Object.keys(settings.categories)),
  );
  const [chosen, setChosen] = useState<ReadonlySet<string>>(
    () =>
      new Set(
        events
          .map((e) => e.id)
          .filter((id) => settings.events[id] !== undefined && settings.events[id] !== 'normal'),
      ),
  );
  const [query, setQuery] = useState('');

  const needle = query.trim().toLocaleLowerCase(locale);
  const shown = upcoming
    .filter((e) => e.title.toLocaleLowerCase(locale).includes(needle))
    .sort((a, b) => a.title.localeCompare(b.title, locale));
  // Yang tersimpan tetapi sedang tidak punya jadwal tidak dihitung: angkanya harus cocok dengan layar.
  const picked =
    choices.filter((c) => categories.has(c.category)).length +
    upcoming.filter((e) => chosen.has(e.id)).length;

  return (
    <>
      <SheetDescription className="mt-0">{t('guard.silence.pickHint')}</SheetDescription>
      <fieldset hidden={choices.length === 0}>
        <legend className="mb-2 text-sm font-medium">{t('guard.silence.byCategory')}</legend>
        <ul className="divide-y border-y text-sm">
          {choices.map(({ category, count }) => (
            <CheckRow
              key={category}
              name={categoryName(category, t)}
              checked={categories.has(category)}
              onChange={() => setCategories(toggled(categories, category))}
              note={t(category === 'sholat' ? 'guard.silence.prayerCount' : 'guard.silence.count', {
                count,
              })}
            />
          ))}
        </ul>
      </fieldset>
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-medium">{t('guard.silence.byEvent')}</legend>
        {upcoming.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('guard.silence.noEvents')}</p>
        ) : (
          <>
            {upcoming.length > SEARCH_FROM ? (
              <SearchField
                className="mb-2"
                label={t('guard.silence.search')}
                value={query}
                onChange={setQuery}
              />
            ) : null}
            <ul className="divide-y border-y text-sm">
              {shown.map((e) => (
                <CheckRow
                  key={e.id}
                  name={e.title}
                  checked={chosen.has(e.id)}
                  onChange={() => setChosen(toggled(chosen, e.id))}
                  note={describeWhen(e, locale, t)}
                />
              ))}
              {shown.length === 0 ? (
                <li className="py-4 text-muted-foreground">{t('guard.silence.noMatch')}</li>
              ) : null}
            </ul>
          </>
        )}
      </fieldset>
      {/* Tetap terlihat saat daftarnya panjang. */}
      <div className="sticky -bottom-5 -mx-5 -mb-5 bg-popover px-5 pt-3 pb-5 sm:-bottom-6 sm:-mx-6 sm:-mb-6 sm:px-6 sm:pb-6">
        <Button size="lg" className="w-full" onClick={() => onSave(categories, chosen)}>
          {t('guard.silence.save', { count: picked })}
        </Button>
      </div>
    </>
  );
}

function CheckRow({
  name,
  note,
  checked,
  onChange,
}: {
  name: string;
  note: ReactNode;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <li>
      <label className="flex min-h-14 cursor-pointer items-center gap-4 py-2">
        <input
          type="checkbox"
          aria-label={name}
          className="size-5 shrink-0 accent-primary"
          checked={checked}
          onChange={onChange}
        />
        <span className="min-w-0">
          <span className="block leading-snug font-medium wrap-break-word">{name}</span>
          <span className="block text-muted-foreground">{note}</span>
        </span>
      </label>
    </li>
  );
}
