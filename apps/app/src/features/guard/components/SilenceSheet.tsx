import type { AutoSilenceSettings, RowOf } from '@lazy-breaker/core';
import {
  Button,
  Card,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  Switch,
} from '@lazy-breaker/ui';
import {
  BedDouble,
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  Dumbbell,
  GraduationCap,
  HeartHandshake,
  MoonStar,
  Plus,
  Presentation,
  User,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/use-platform';
import { useStringList } from '@/shared/use-string-list';
import {
  applySelection,
  categoryName,
  silencedEvents,
  type SilenceCategory,
  type SilenceChoice,
} from '../lib/silence';
import { SilencePicker } from './SilencePicker';

export type SilenceView = 'main' | 'pick' | 'access';

const ICONS: Record<SilenceCategory, LucideIcon> = {
  kuliah: GraduationCap,
  kerja: BriefcaseBusiness,
  rapat: Presentation,
  sholat: MoonStar,
  ibadah: HeartHandshake,
  tidur: BedDouble,
  organisasi: Users,
  olahraga: Dumbbell,
  pribadi: User,
};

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
        <SheetHeader closeLabel={t('common.close')}>{title[view ?? 'main']}</SheetHeader>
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
      <ol className="flex list-decimal flex-col gap-3 pl-5">
        {steps.map((step) => (
          <li key={step} className="pl-1">
            {step}
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-3">
        <Button size="lg" onClick={() => void soundMode.openAccessSettings()}>
          {t('guard.silence.accessOpen')}
        </Button>
        <Button size="lg" variant="ghost" onClick={onLater}>
          {t('guard.silence.accessLater')}
        </Button>
      </div>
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
      <Card>
        <ul className="divide-y">
          {categories.length === 0 && single.length === 0 ? (
            <li className="flex min-h-14 items-center px-5 py-3 text-muted-foreground">
              {t('guard.silence.noneYet')}
            </li>
          ) : null}
          {categories.map(({ category, mode }) => (
            <SoundRow
              key={category}
              icon={ICONS[category]}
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
              icon={CalendarDays}
              name={event.title}
              note={t('guard.silence.onlyThis')}
              value={settings.events[event.id] ?? 'silent'}
              options={['silent', 'vibrate', 'normal']}
              onChange={(next) => onChange({ events: { ...settings.events, [event.id]: next } })}
            />
          ))}
          <li>
            <button
              type="button"
              onClick={onPick}
              className="flex min-h-12 w-full items-center gap-4 rounded-b-lg px-5 font-medium outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
              {t('guard.silence.pick')}
            </button>
          </li>
        </ul>
      </Card>
      <section aria-labelledby="callers-title">
        <h3 id="callers-title" className="mb-2 font-medium">
          {t('guard.silence.callers')}
        </h3>
        <Card>
          <ul className="divide-y">
            <CallerRow
              label={t('guard.silence.starred')}
              hint={t('guard.silence.starredHint')}
              checked={settings.allowStarredCalls}
              onChange={(allowStarredCalls) => onChange({ allowStarredCalls })}
            />
            <CallerRow
              label={t('guard.silence.repeat')}
              hint={t('guard.silence.repeatHint')}
              checked={settings.allowRepeatCallers}
              onChange={(allowRepeatCallers) => onChange({ allowRepeatCallers })}
            />
          </ul>
        </Card>
      </section>
    </>
  );
}

function SoundRow<T extends 'normal' | 'vibrate' | 'silent'>({
  icon: Icon,
  name,
  note,
  value,
  options,
  onChange,
}: {
  icon: LucideIcon;
  name: string;
  note?: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}) {
  const { t } = useTranslation();
  return (
    <li className="flex min-h-12 items-center gap-4 py-1 pr-2 pl-5">
      <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
      <span className="min-w-0 flex-1 py-1">
        <span className="block leading-snug font-medium text-pretty">{name}</span>
        {note ? <span className="block text-sm text-muted-foreground">{note}</span> : null}
      </span>
      <span className="relative shrink-0 text-muted-foreground">
        <select
          aria-label={t('guard.silence.soundOf', { name })}
          value={value}
          onChange={(e) => {
            const next = options.find((o) => o === e.target.value);
            if (next) onChange(next);
          }}
          className="h-11 appearance-none rounded-md bg-transparent pr-9 pl-3 text-right text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring [&>option]:bg-popover [&>option]:text-foreground"
        >
          {options.map((o) => (
            <option key={o} value={o}>
              {t(`guard.silence.mode.${o as string}`)}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
        />
      </span>
    </li>
  );
}

function CallerRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <li>
      <label className="flex min-h-14 cursor-pointer items-center gap-4 px-5 py-2">
        <span className="min-w-0 flex-1">
          <span className="block leading-snug font-medium">{label}</span>
          <span className="block text-sm text-muted-foreground">{hint}</span>
        </span>
        <Switch checked={checked} aria-label={label} onCheckedChange={onChange} />
      </label>
    </li>
  );
}
