import type { AutoSilenceSettings, RowOf } from '@lazy-breaker/core';
import { Button, Card, SheetDescription } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { describeRepeat, formatDay, formatWallClock } from '@/features/schedule';
import { SearchField } from '@/shared/ListControls';
import { categoryName, type SilenceChoice } from '../lib/silence';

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
  const when = (e: RowOf<'events'>) =>
    [
      e.rrule ? describeRepeat(e, t) : formatDay(e.start_date, locale),
      ...(e.start_time ? [formatWallClock(e.start_time, locale)] : []),
    ].join(', ');

  // Yang tersimpan tetapi sedang tidak punya jadwal tidak dihitung: angkanya harus cocok dengan layar.
  const picked =
    choices.filter((c) => categories.has(c.category)).length +
    upcoming.filter((e) => chosen.has(e.id)).length;

  return (
    <>
      <SheetDescription className="mt-0">{t('guard.silence.pickHint')}</SheetDescription>
      <fieldset hidden={choices.length === 0}>
        <legend className="mb-2 font-medium">{t('guard.silence.byCategory')}</legend>
        <Card>
          <ul className="divide-y">
            {choices.map(({ category, count }) => (
              <li key={category}>
                <label className="flex min-h-12 cursor-pointer items-center gap-4 px-4 hover:bg-secondary">
                  <input
                    type="checkbox"
                    aria-label={categoryName(category, t)}
                    className="size-5 shrink-0 accent-primary"
                    checked={categories.has(category)}
                    onChange={() => setCategories(toggled(categories, category))}
                  />
                  <span className="min-w-0 flex-1 font-medium">{categoryName(category, t)}</span>
                  <span className="shrink-0 text-sm text-muted-foreground">
                    {t(
                      category === 'sholat' ? 'guard.silence.prayerCount' : 'guard.silence.count',
                      {
                        count,
                      },
                    )}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </Card>
      </fieldset>
      <fieldset className="min-w-0">
        <legend className="mb-2 font-medium">{t('guard.silence.byEvent')}</legend>
        {upcoming.length === 0 ? (
          <p className="text-muted-foreground">{t('guard.silence.noEvents')}</p>
        ) : (
          <>
            <SearchField label={t('guard.silence.search')} value={query} onChange={setQuery} />
            <Card className="mt-2 max-h-56 overflow-y-auto">
              <ul className="divide-y">
                {shown.map((e) => (
                  <li key={e.id}>
                    <label className="flex min-h-14 cursor-pointer items-center gap-4 px-4 py-2 hover:bg-secondary">
                      <input
                        type="checkbox"
                        className="size-5 shrink-0 accent-primary"
                        checked={chosen.has(e.id)}
                        onChange={() => setChosen(toggled(chosen, e.id))}
                      />
                      <span className="min-w-0">
                        <span className="block leading-snug font-medium text-pretty">
                          {e.title}
                        </span>
                        <span className="block text-sm text-muted-foreground">{when(e)}</span>
                      </span>
                    </label>
                  </li>
                ))}
                {shown.length === 0 ? (
                  <li className="px-4 py-4 text-muted-foreground">{t('guard.silence.noMatch')}</li>
                ) : null}
              </ul>
            </Card>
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
