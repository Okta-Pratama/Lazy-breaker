import { toLocalDay, type AutoSilenceSettings, type RowOf } from '@lazy-breaker/core';
import { Button, Card, cn } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { describeRepeat, formatDay, formatWallClock } from '@/features/schedule';
import { SearchField } from '@/shared/ListControls';
import { categoryName, SILENCE_CATEGORIES } from '../lib/silence';

function toggled(set: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(set);
  if (!next.delete(id)) next.add(id);
  return next;
}

/** Centang kategori dan jadwal apa saja yang disenyapkan. Baru berlaku setelah "Simpan". */
export function SilencePicker({
  settings,
  events,
  onSave,
}: {
  settings: AutoSilenceSettings;
  events: readonly RowOf<'events'>[];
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

  // Jadwal sekali yang sudah lewat tidak akan terjadi lagi.
  const upcoming = events.filter(
    (e) =>
      e.is_active &&
      e.kind !== 'step' &&
      (e.rrule !== null || e.start_date >= toLocalDay(new Date(), e.timezone)),
  );
  const needle = query.trim().toLocaleLowerCase(locale);
  const shown = upcoming
    .filter((e) => e.title.toLocaleLowerCase(locale).includes(needle))
    .sort((a, b) => a.title.localeCompare(b.title, locale));
  const when = (e: RowOf<'events'>) =>
    [
      e.rrule ? describeRepeat(e, t) : formatDay(e.start_date, locale),
      ...(e.start_time ? [formatWallClock(e.start_time, locale)] : []),
    ].join(', ');

  return (
    <>
      <fieldset>
        <legend className="mb-2 font-medium">{t('guard.silence.byCategory')}</legend>
        <div className="grid grid-cols-2 gap-2">
          {SILENCE_CATEGORIES.map((category) => (
            <label
              key={category}
              className={cn(
                'flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-input px-3 font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                categories.has(category) ? 'border-primary bg-accent' : 'hover:bg-secondary',
              )}
            >
              <input
                type="checkbox"
                className="size-5 shrink-0 accent-primary outline-none"
                checked={categories.has(category)}
                onChange={() => setCategories(toggled(categories, category))}
              />
              {categoryName(category, t)}
            </label>
          ))}
        </div>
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
          {t('guard.silence.save', { count: categories.size + chosen.size })}
        </Button>
      </div>
    </>
  );
}
