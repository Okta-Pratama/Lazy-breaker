import type { GuardSettings } from '@lazy-breaker/core';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
} from '@lazy-breaker/ui';
import type { InstalledApp } from '@lazy-breaker/platform';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/use-platform';
import { useNativeGuard } from '../lib/use-guard-data';

const inputClass =
  'h-11 w-28 rounded-md border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 aria-invalid:border-destructive sm:text-sm';

/** Nyala/mati service di HP ini. Mematikan diberi konfirmasi karena ada penalti Guard mati (04 §2.4). */
export function ServiceCard() {
  const { t } = useTranslation();
  const { guard } = usePlatform();
  const { state, refresh } = useNativeGuard();
  const [confirm, setConfirm] = useState(false);
  if (!guard.isSupported() || !state) return null;
  const enabled = state.status.enabled;
  // Aktif tapi tidak berjalan = dibunuh sistem/OEM; aplikasi mencoba menyalakannya lagi saat dibuka.
  const stalled = enabled && !state.status.running;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('guard.settings.serviceTitle')}</CardTitle>
        <CardDescription>
          {t(
            stalled
              ? 'guard.settings.serviceStalled'
              : enabled
                ? 'guard.settings.serviceOn'
                : 'guard.settings.serviceOff',
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {enabled && !stalled ? (
          <Button variant="outline" onClick={() => setConfirm(true)}>
            {t('guard.settings.stop')}
          </Button>
        ) : (
          <Button
            onClick={() =>
              void guard
                .start()
                .then(refresh)
                .catch(() => undefined)
            }
          >
            {t('guard.settings.start')}
          </Button>
        )}
        <ConfirmDialog
          open={confirm}
          onOpenChange={setConfirm}
          title={t('guard.settings.stopTitle')}
          description={t('guard.settings.stopDescription')}
          confirmLabel={t('guard.settings.stopConfirm')}
          cancelLabel={t('guard.settings.cancel')}
          destructive
          onConfirm={() => void guard.stop().then(refresh)}
        />
      </CardContent>
    </Card>
  );
}

export function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        className="mt-0.5 size-5 accent-primary"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="flex flex-col">
        <span className="text-sm font-medium">{label}</span>
        {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
      </span>
    </label>
  );
}

export function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error: string | null;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="flex flex-col items-end gap-1">
        {children}
        {error ? <span className="text-xs text-destructive">{error}</span> : null}
      </div>
    </div>
  );
}

/** Angka yang disimpan saat keluar dari field (blur) atau Enter. */
export function NumberRow({
  label,
  value,
  min,
  max,
  unit,
  onSave,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  onSave: (value: number) => void;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState(String(value));
  const id = `guard-${label}`;
  const parsed = Number(text);
  const valid = text.trim() !== '' && Number.isInteger(parsed) && parsed >= min && parsed <= max;
  const commit = () => {
    if (valid && parsed !== value) onSave(parsed);
  };
  return (
    <Field id={id} label={label} error={valid ? null : t('guard.errors.minutes', { min, max })}>
      <span className="flex items-center gap-2">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          aria-invalid={valid ? undefined : true}
          className={inputClass}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && commit()}
        />
        <span className="w-12 text-sm text-muted-foreground">
          {unit ?? t('guard.settings.minutesUnit')}
        </span>
      </span>
    </Field>
  );
}

export function TimeRow({
  label,
  value,
  onSave,
}: {
  label: string;
  value: string;
  onSave: (value: string) => void;
}) {
  const id = `guard-${label}`;
  return (
    <Field id={id} label={label} error={null}>
      <input
        id={id}
        type="time"
        className={inputClass}
        defaultValue={value}
        onBlur={(e) => e.target.value && e.target.value !== value && onSave(e.target.value)}
      />
    </Field>
  );
}

/** Peringatan sebelum habis, mis. "5, 1" menit. */
export function WarnRow({
  value,
  onSave,
}: {
  value: GuardSettings['warnBeforeMinutes'];
  onSave: (value: number[]) => void;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState(value.join(', '));
  const id = 'guard-warn';
  const parts = text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);
  const valid = parts.every((n) => Number.isInteger(n) && n >= 1 && n <= 60) && parts.length <= 5;
  return (
    <Field
      id={id}
      label={t('guard.settings.warn')}
      error={valid ? null : t('guard.settings.warnError')}
    >
      <input
        id={id}
        inputMode="numeric"
        aria-invalid={valid ? undefined : true}
        className={inputClass}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          if (!valid) return;
          const next = [...new Set(parts)].sort((a, b) => b - a);
          if (next.join() !== value.join()) onSave(next);
        }}
      />
    </Field>
  );
}

/**
 * Aplikasi yang tidak pernah diblokir (04 §1), mis. aplikasi bank pilihan pengguna.
 * Telepon, SMS, peta, dan Lazy Breaker sudah dilindungi di native tanpa perlu ditambah.
 */
export function AlwaysAllowedCard({
  value,
  onSave,
}: {
  value: readonly string[];
  onSave: (value: string[]) => void;
}) {
  const { t } = useTranslation();
  const { guard } = usePlatform();
  const native = guard.isSupported();
  const [apps, setApps] = useState<InstalledApp[] | null>(null);
  const [choice, setChoice] = useState('');
  useEffect(() => {
    if (!native) return;
    let alive = true;
    guard.listInstalledApps().then(
      (list) => {
        if (alive) setApps([...list].sort((a, b) => a.label.localeCompare(b.label)));
      },
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [guard, native]);
  const label = (id: string) => apps?.find((a) => a.id === id)?.label ?? id;
  const candidates = apps?.filter((a) => !value.includes(a.id)) ?? [];
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('guard.settings.allowedTitle')}</CardTitle>
        <CardDescription>{t('guard.settings.allowedHint')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <ul className="flex flex-col divide-y">
          {value.map((id) => (
            <li key={id} className="flex items-center justify-between gap-2 py-2 text-sm">
              <span className="min-w-0 truncate">{label(id)}</span>
              <Button
                variant="ghost"
                size="sm"
                aria-label={t('guard.settings.allowedRemove', { app: label(id) })}
                onClick={() => onSave(value.filter((v) => v !== id))}
              >
                {t('guard.settings.remove')}
              </Button>
            </li>
          ))}
        </ul>
        {native ? (
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex flex-col gap-1">
              <label htmlFor="guard-allowed-add" className="text-sm font-medium">
                {t('guard.settings.allowedAdd')}
              </label>
              <select
                id="guard-allowed-add"
                className="h-11 max-w-64 rounded-md border border-input bg-card px-3 text-base sm:text-sm"
                value={choice}
                onChange={(e) => setChoice(e.target.value)}
              >
                <option value="">{t('guard.settings.allowedPick')}</option>
                {candidates.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.label}
                  </option>
                ))}
              </select>
            </div>
            <Button
              disabled={choice === ''}
              onClick={() => {
                onSave([...value, choice]);
                setChoice('');
              }}
            >
              {t('guard.settings.allowedAddButton')}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
