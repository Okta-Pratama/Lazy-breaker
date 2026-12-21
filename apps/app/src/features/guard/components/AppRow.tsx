import type { RowOf } from '@lazy-breaker/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRepository } from '@/app/data/hooks';
import { GUARD_CHANGED } from '../lib/use-guard-sync';

const notifyNative = () => window.dispatchEvent(new Event(GUARD_CHANGED));

export function AppRow({ app }: { app: RowOf<'guard_apps'> }) {
  const { t } = useTranslation();
  const repo = useRepository('guard_apps');
  const [cap, setCap] = useState(
    app.daily_cap_minutes === null ? '' : String(app.daily_cap_minutes),
  );
  const parsed = cap.trim() === '' ? null : Number(cap);
  const valid = parsed === null || (Number.isInteger(parsed) && parsed >= 0 && parsed <= 1440);
  const capId = `cap-${app.id}`;

  const saveCap = () => {
    if (!repo || !valid || parsed === app.daily_cap_minutes) return;
    void repo.update(app.id, { daily_cap_minutes: parsed }).then(notifyNative);
  };

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
      <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          className="size-5 accent-primary"
          checked={app.is_limited}
          onChange={(e) => {
            if (repo) void repo.update(app.id, { is_limited: e.target.checked }).then(notifyNative);
          }}
        />
        <span className="min-w-0">
          <span className="block truncate">{app.display_name}</span>
          <span className="block text-xs text-muted-foreground">
            {t(`guard.category.${app.category}`)}
          </span>
        </span>
      </label>
      {app.is_limited ? (
        <div className="flex flex-col gap-1">
          <label htmlFor={capId} className="text-xs text-muted-foreground">
            {t('guard.apps.capLabel')}
          </label>
          <input
            id={capId}
            type="number"
            inputMode="numeric"
            min={0}
            max={1440}
            placeholder={t('guard.apps.capNone')}
            aria-invalid={valid ? undefined : true}
            className="h-11 w-28 rounded-md border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 aria-invalid:border-destructive sm:text-sm"
            value={cap}
            onChange={(e) => setCap(e.target.value)}
            onBlur={saveCap}
            onKeyDown={(e) => {
              if (e.key === 'Enter') saveCap();
            }}
          />
          {!valid ? (
            <span className="text-xs text-destructive">
              {t('guard.errors.minutes', { min: 0, max: 1440 })}
            </span>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
