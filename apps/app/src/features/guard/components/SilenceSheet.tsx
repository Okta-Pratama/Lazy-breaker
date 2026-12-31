import type { AutoSilenceSettings, RowOf } from '@lazy-breaker/core';
import {
  Button,
  ListRow,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  Switch,
} from '@lazy-breaker/ui';
import { useEffect, useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/use-platform';
import { SELECT_CLASS } from '@/shared/SelectField';
import { SheetActions } from '@/shared/SheetActions';
import { useStringList } from '@/shared/use-string-list';
import { BellPicture } from '@/shared/pictures/BellPicture';
import { applySelection, categoryName, silencedEvents, type SilenceChoice } from '../lib/silence';
import { SilencePicker } from './SilencePicker';

export type SilenceView = 'main' | 'pick' | 'access';

/** Rincian Senyap otomatis: apa yang disenyapkan, pilih yang lain, dan izin Jangan Ganggu. */
export function SilenceSheet({
  view,
  onView,
  settings,
  events,
  upcoming,
  choices,
  access,
  onChange,
}: {
  view: SilenceView | null;
  onView: (view: SilenceView | null) => void;
  settings: AutoSilenceSettings;
  events: readonly RowOf<'events'>[];
  upcoming: readonly RowOf<'events'>[];
  choices: readonly SilenceChoice[];
  access: boolean | null;
  onChange: (patch: Partial<AutoSilenceSettings>) => void;
}) {
  const { t } = useTranslation();
  const title = {
    main: t('guard.silence.title'),
    pick: t('guard.silence.pickTitle'),
    access: t('guard.silence.accessTitle'),
  };

  // Pengguna kembali dari layar Android dengan izin: selesaikan niatnya, jangan minta ketuk lagi.
  useEffect(() => {
    if (view !== 'access' || access !== true) return;
    onChange({ enabled: true });
    onView('main');
  }, [view, access, onChange, onView]);

  return (
    <Sheet open={view !== null} onOpenChange={(open) => (open ? undefined : onView(null))}>
      <SheetContent aria-describedby={undefined}>
        <SheetHeader picture={<BellPicture />} closeLabel={t('common.close')}>
          {title[view ?? 'main']}
        </SheetHeader>
        {view === 'pick' ? (
          <SilencePicker
            settings={settings}
            events={events}
            upcoming={upcoming}
            choices={choices}
            onSave={(categories, eventIds) => {
              onChange(applySelection(settings, categories, eventIds));
              onView('main');
            }}
          />
        ) : view === 'access' ? (
          <AccessStep onLater={() => onView(null)} />
        ) : (
          <Main
            settings={settings}
            events={upcoming}
            choices={choices}
            onChange={onChange}
            onPick={() => onView('pick')}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

/** Penjelasan sebelum membuka layar izin Android (CLAUDE §9). */
function AccessStep({ onLater }: { onLater: () => void }) {
  const { t } = useTranslation();
  const { soundMode } = usePlatform();
  const steps = useStringList('guard.silence.accessSteps');
  return (
    <>
      <SheetDescription className="mt-0">{t('guard.silence.accessBody')}</SheetDescription>
      <ol className="flex list-decimal flex-col gap-4 pl-5 text-sm">
        {steps.map((step) => (
          <li key={step} className="pl-1">
            {step}
          </li>
        ))}
      </ol>
      <SheetActions>
        <Button size="lg" variant="ghost" onClick={onLater}>
          {t('guard.silence.accessLater')}
        </Button>
        <Button size="lg" onClick={() => void soundMode.openAccessSettings()}>
          {t('guard.silence.accessOpen')}
        </Button>
      </SheetActions>
    </>
  );
}

function Main({
  settings,
  events,
  choices,
  onChange,
  onPick,
}: {
  settings: AutoSilenceSettings;
  events: readonly RowOf<'events'>[];
  choices: readonly SilenceChoice[];
  onChange: (patch: Partial<AutoSilenceSettings>) => void;
  onPick: () => void;
}) {
  const { t } = useTranslation();
  const categories = choices.flatMap(({ category }) => {
    const mode = settings.categories[category];
    return mode ? [{ category, mode }] : [];
  });
  const single = silencedEvents(settings, events);
  return (
    <>
      <SheetDescription className="mt-0">{t('guard.silence.description')}</SheetDescription>
      <Part title={t('guard.silence.which')}>
        {categories.length === 0 && single.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('guard.silence.noneYet')}</p>
        ) : (
          <ul className="divide-y border-y text-sm">
            {categories.map(({ category, mode }) => (
              <SoundRow
                key={category}
                name={categoryName(category, t)}
                value={mode}
                options={['silent', 'vibrate']}
                onChange={(next) =>
                  onChange({ categories: { ...settings.categories, [category]: next } })
                }
              />
            ))}
            {single.map((event) => (
              <SoundRow
                key={event.id}
                name={event.title}
                note={t('guard.silence.onlyThis')}
                value={settings.events[event.id] ?? 'silent'}
                options={['silent', 'vibrate', 'normal']}
                onChange={(next) => onChange({ events: { ...settings.events, [event.id]: next } })}
              />
            ))}
          </ul>
        )}
        <Button variant="outline" className="mt-4" onClick={onPick}>
          {t('guard.silence.pick')}
        </Button>
      </Part>
      <Part title={t('guard.silence.callers')}>
        <ul className="divide-y border-t text-sm">
          <ListRow
            title={t('guard.silence.starred')}
            note={t('guard.silence.starredHint')}
            control={
              <Switch
                checked={settings.allowStarredCalls}
                aria-label={t('guard.silence.starred')}
                onCheckedChange={(allowStarredCalls) => onChange({ allowStarredCalls })}
              />
            }
          />
          <ListRow
            title={t('guard.silence.repeat')}
            note={t('guard.silence.repeatHint')}
            control={
              <Switch
                checked={settings.allowRepeatCallers}
                aria-label={t('guard.silence.repeat')}
                onCheckedChange={(allowRepeatCallers) => onChange({ allowRepeatCallers })}
              />
            }
          />
        </ul>
      </Part>
    </>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <h3 id={id} className="mb-2 text-sm font-medium">
        {title}
      </h3>
      {children}
    </section>
  );
}

function SoundRow<T extends 'normal' | 'vibrate' | 'silent'>({
  name,
  note,
  value,
  options,
  onChange,
}: {
  name: string;
  note?: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}) {
  const { t } = useTranslation();
  return (
    <ListRow
      align="center"
      title={<span className="wrap-break-word">{name}</span>}
      note={note}
      control={
        <select
          aria-label={t('guard.silence.soundOf', { name })}
          value={value}
          onChange={(e) => {
            const next = options.find((o) => o === e.target.value);
            if (next) onChange(next);
          }}
          className={SELECT_CLASS}
        >
          {options.map((o) => (
            <option key={o} value={o}>
              {t(`guard.silence.mode.${o as string}`)}
            </option>
          ))}
        </select>
      }
    />
  );
}
