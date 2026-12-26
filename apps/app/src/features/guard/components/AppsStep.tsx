import type { RowOf } from '@lazy-breaker/core';
import type { InstalledApp } from '@lazy-breaker/platform';
import { Button, Skeleton } from '@lazy-breaker/ui';
import { AppWindow, FilePlus } from 'lucide-react';
import { useEffect, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { SearchField } from '@/shared/ListControls';
import { SAVE_FORM_CLASS, SaveBar } from '@/shared/SaveBar';
import { GivenNote } from '@/shared/SetupStep';
import { saveSelection, selectableApps, suggested } from '../lib/apps';

/** Sampai sebanyak ini daftarnya terbaca sekali lihat, jadi kotak cari hanya menambah isian. */
const SEARCH_FROM = 8;

/** Pilih aplikasi yang dibatasi di perangkat ini; saran (game, media sosial, video) di atas. */
export function AppsStep({
  given,
  deviceId,
  saved,
  alwaysAllowed,
  desktop,
  onSaved,
}: {
  /** Izin yang baru saja diberikan di langkah sebelumnya. */
  given: string | null;
  deviceId: string;
  /** Aplikasi perangkat ini yang pernah dipilih. */
  saved: readonly RowOf<'guard_apps'>[];
  alwaysAllowed: readonly string[];
  desktop: boolean;
  onSaved: (count: number) => void;
}) {
  const { t, i18n } = useTranslation();
  const { guard } = usePlatform();
  const repo = useRepository('guard_apps');
  const [apps, setApps] = useState<InstalledApp[] | null>(null);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [query, setQuery] = useState('');
  const [error, setError] = useState<'none' | 'pickFailed' | null>(null);
  const [busy, setBusy] = useState(false);

  // Dimuat sekali saat langkah ini dibuka: ikonnya cukup berat, dan pilihan awalnya ikut di sini.
  const [initial] = useState({ saved, alwaysAllowed });
  useEffect(() => {
    let alive = true;
    const ready = (list: InstalledApp[]) => {
      if (!alive) return;
      setApps(list);
      setSelected(
        new Set(
          initial.saved.length > 0
            ? initial.saved.filter((a) => a.is_limited).map((a) => a.app_id)
            : list.filter(suggested).map((a) => a.id),
        ),
      );
    };
    Promise.all([guard.listInstalledApps(), guard.getProtectedApps()]).then(
      ([installed, protectedIds]) =>
        ready(selectableApps(installed, protectedIds, initial.alwaysAllowed)),
      () => ready([]),
    );
    return () => {
      alive = false;
    };
  }, [guard, initial]);

  const toggle = (id: string) => {
    setError(null);
    const next = new Set(selected);
    if (!next.delete(id)) next.add(id);
    setSelected(next);
  };
  // Windows: game yang tidak ada di Start Menu dipilih langsung dari file .exe-nya.
  const pickExe = () => {
    setError(null);
    guard.pickApp().then(
      (app) => {
        if (!app) return;
        setApps((list) => (list?.some((a) => a.id === app.id) ? list : [app, ...(list ?? [])]));
        setSelected((now) => new Set(now).add(app.id));
      },
      () => setError('pickFailed'),
    );
  };
  const submit = (e: SyntheticEvent) => {
    e.preventDefault();
    if (!apps || !repo) return;
    if (selected.size === 0) {
      setError('none');
      return;
    }
    setBusy(true);
    saveSelection(repo, deviceId, apps, saved, selected).then(
      () => onSaved(selected.size),
      () => setBusy(false),
    );
  };

  const needle = query.trim().toLocaleLowerCase(i18n.language);
  const shown = apps?.filter((a) => a.label.toLocaleLowerCase(i18n.language).includes(needle));

  return (
    <form onSubmit={submit} className={SAVE_FORM_CLASS} noValidate>
      <div className="flex max-w-xl min-w-0 flex-col gap-4 text-sm">
        <GivenNote name={given} />
        <AppWindow aria-hidden="true" className="size-6" strokeWidth={1.75} />
        <h2 className="text-base font-semibold text-balance">{t('guard.setup.apps.title')}</h2>
        <p className="leading-relaxed">
          {t(desktop ? 'guard.setup.apps.whyDesktop' : 'guard.setup.apps.why')}
        </p>
        {apps && shown ? (
          <>
            {apps.length > SEARCH_FROM ? (
              <SearchField
                className="mt-2"
                label={t('guard.setup.apps.search')}
                value={query}
                onChange={setQuery}
              />
            ) : null}
            <fieldset className="min-w-0">
              <legend className="sr-only">{t('guard.setup.apps.title')}</legend>
              <ul className="divide-y border-y">
                {shown.map((app) => (
                  <li key={app.id}>
                    <label className="flex min-h-14 cursor-pointer items-center gap-4 py-2">
                      <input
                        type="checkbox"
                        aria-label={app.label}
                        className="size-5 shrink-0 accent-primary"
                        checked={selected.has(app.id)}
                        onChange={() => toggle(app.id)}
                      />
                      {app.iconDataUrl ? (
                        <img src={app.iconDataUrl} alt="" className="size-8 shrink-0 rounded-md" />
                      ) : null}
                      <span className="min-w-0">
                        <span className="block leading-snug font-medium wrap-break-word">
                          {app.label}
                        </span>
                        <span className="block text-muted-foreground">
                          {t(`guard.category.${app.category}`)}
                        </span>
                      </span>
                    </label>
                  </li>
                ))}
                {shown.length === 0 ? (
                  <li className="py-4 text-muted-foreground">{t('guard.setup.apps.noMatch')}</li>
                ) : null}
              </ul>
            </fieldset>
            {desktop ? (
              <Button type="button" variant="outline" className="self-start" onClick={pickExe}>
                <FilePlus aria-hidden="true" strokeWidth={1.75} />
                {t('guard.setup.apps.pickExe')}
              </Button>
            ) : null}
          </>
        ) : (
          <Skeleton className="h-64 w-full" aria-label={t('guard.setup.apps.loading')} />
        )}
      </div>
      <SaveBar>
        {error ? (
          <p role="alert" className="w-full text-sm text-destructive">
            {t(`guard.setup.apps.${error}`)}
          </p>
        ) : null}
        <Button type="submit" size="lg" className="lg:flex-1" disabled={!apps || !repo || busy}>
          {selected.size === 0
            ? t('guard.setup.apps.saveNone')
            : t('guard.setup.apps.save', { count: selected.size })}
        </Button>
      </SaveBar>
    </form>
  );
}
