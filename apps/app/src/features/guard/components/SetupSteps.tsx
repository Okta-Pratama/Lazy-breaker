import type { GuardPermissionType, InstalledApp } from '@lazy-breaker/platform';
import { Button, TextField } from '@lazy-breaker/ui';
import { Check, ExternalLink, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

/** Kerangka satu langkah: judul, isi, dan tombol di bawah (Lanjut selalu jadi tombol utama). */
export function StepFrame({
  icon: Icon,
  title,
  children,
  footer,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <section aria-labelledby="guard-step-title" className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <Icon aria-hidden="true" className="size-5" />
        </span>
        <h2 id="guard-step-title" className="text-xl font-semibold text-balance">
          {title}
        </h2>
      </div>
      <div className="flex flex-col gap-3 text-sm leading-relaxed">{children}</div>
      <div className="flex flex-wrap gap-2">{footer}</div>
    </section>
  );
}

/**
 * Layar penjelasan sebelum izin (aturan pemilik: setiap izin Android didahului penjelasan).
 * Tombol Lanjut baru aktif setelah izin wajib diberikan; izin opsional boleh dilewati.
 */
export function PermissionStep({
  icon,
  type,
  granted,
  required,
  onOpen,
  onNext,
}: {
  icon: LucideIcon;
  type: Exclude<GuardPermissionType, 'appDetails'>;
  granted: boolean;
  required: boolean;
  onOpen: () => void;
  onNext: () => void;
}) {
  const { t } = useTranslation();
  const points = t(`guard.setup.${type}.points`, { returnObjects: true }) as unknown;
  return (
    <StepFrame
      icon={icon}
      title={t(`guard.setup.${type}.title`)}
      footer={
        <>
          {granted ? (
            <Button onClick={onNext}>{t('guard.setup.next')}</Button>
          ) : (
            <Button onClick={onOpen}>{t(`guard.setup.${type}.open`)}</Button>
          )}
          {!granted && !required ? (
            <Button variant="ghost" onClick={onNext}>
              {t('guard.setup.skip')}
            </Button>
          ) : null}
        </>
      }
    >
      <p>{t(`guard.setup.${type}.why`)}</p>
      {points !== null && typeof points === 'object' ? (
        <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
          {Object.values(points).map((point) => (
            <li key={String(point)}>{String(point)}</li>
          ))}
        </ul>
      ) : null}
      <p
        className={
          granted ? 'flex items-center gap-2 font-medium text-primary' : 'text-muted-foreground'
        }
        role="status"
      >
        {granted ? <Check aria-hidden="true" className="size-4" /> : null}
        {granted ? t('guard.setup.granted') : t('guard.setup.returnHint')}
      </p>
    </StepFrame>
  );
}

/** Merek HP yang punya panduan sendiri (dontkillmyapp.com). */
const OEM_GUIDES = new Set([
  'xiaomi',
  'samsung',
  'oppo',
  'realme',
  'vivo',
  'huawei',
  'honor',
  'oneplus',
  'infinix',
  'asus',
]);

export function OemGuide({ manufacturer }: { manufacturer: string }) {
  const { t } = useTranslation();
  const brand = manufacturer.toLowerCase();
  const known = OEM_GUIDES.has(brand);
  return (
    <div className="flex flex-col gap-2 rounded-md border p-3">
      <p className="font-medium">{t('guard.setup.battery.oemTitle', { brand: manufacturer })}</p>
      <p className="text-muted-foreground">
        {known ? t(`guard.setup.battery.oem.${brand}`) : t('guard.setup.battery.oem.generic')}
      </p>
      <a
        className="inline-flex items-center gap-1 self-start text-primary underline underline-offset-4"
        href={`https://dontkillmyapp.com/${known ? brand : ''}`}
        target="_blank"
        rel="noreferrer"
      >
        {t('guard.setup.battery.guideLink')}
        <ExternalLink aria-hidden="true" className="size-3.5" />
      </a>
    </div>
  );
}

export function AppPicker({
  apps,
  selected,
  onToggle,
}: {
  apps: readonly InstalledApp[];
  selected: ReadonlySet<string>;
  onToggle: (id: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="sr-only">{t('guard.setup.apps.title')}</legend>
      {apps.map((app) => (
        <label
          key={app.id}
          className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 hover:bg-secondary"
        >
          <input
            type="checkbox"
            className="size-5 accent-primary"
            checked={selected.has(app.id)}
            onChange={() => onToggle(app.id)}
          />
          {app.iconDataUrl ? (
            <img src={app.iconDataUrl} alt="" className="size-8 rounded-md" />
          ) : (
            <span aria-hidden="true" className="size-8 rounded-md bg-secondary" />
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate">{app.label}</span>
            <span className="block text-xs text-muted-foreground">
              {t(`guard.category.${app.category}`)}
            </span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

export function MinutesField({
  label,
  hint,
  initial,
  min,
  max,
  onSave,
  saveLabel,
}: {
  label: string;
  hint?: string;
  initial: number;
  min: number;
  max: number;
  onSave: (value: number) => void;
  saveLabel: string;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState(String(initial));
  const [touched, setTouched] = useState(false);
  const parsed = Number(text);
  const valid = text.trim() !== '' && Number.isInteger(parsed) && parsed >= min && parsed <= max;
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSave(parsed);
      }}
    >
      <TextField
        className="w-56"
        label={label}
        hint={hint}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => setTouched(true)}
        error={touched && !valid ? t('guard.errors.minutes', { min, max }) : null}
      />
      <Button type="submit" disabled={!valid}>
        {saveLabel}
      </Button>
    </form>
  );
}
