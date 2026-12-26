import { DEFAULT_ALLOWED_APPS, type GuardSettings } from '@lazy-breaker/core';
import type { InstalledApp } from '@lazy-breaker/platform';
import { Button, ListRow, Section } from '@lazy-breaker/ui';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { GuardSettingsPatch } from '@/app/data/guard-settings';
import { usePlatform } from '@/app/use-platform';
import { SelectField } from '@/shared/SelectField';
import { useUndoableAction } from '@/shared/use-undoable';

interface Installed {
  apps: InstalledApp[];
  /** Dilindungi native: telepon, SMS, peta, pengaturan, dan Lazybreaker sendiri. */
  protectedIds: string[];
}

/** Aplikasi di perangkat ini; `null` di web, atau selama dimuat. */
function useInstalled(): Installed | null {
  const { guard } = usePlatform();
  const [installed, setInstalled] = useState<Installed | null>(null);
  useEffect(() => {
    if (!guard.isSupported()) return;
    let alive = true;
    Promise.all([guard.listInstalledApps(), guard.getProtectedApps()]).then(
      ([apps, protectedIds]) => {
        if (alive) setInstalled({ apps, protectedIds });
      },
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [guard]);
  return installed;
}

/**
 * Aplikasi yang tidak pernah dikunci (04 §1), mis. aplikasi bank. Yang sudah dilindungi native
 * hanya disebut di kalimatnya: tombol hapus di sana tidak mengubah apa pun.
 */
export function AlwaysAllowed({
  settings: { alwaysAllowed, allowedNames },
  names,
  onSave,
}: {
  settings: Pick<GuardSettings, 'alwaysAllowed' | 'allowedNames'>;
  /** Nama aplikasi yang pernah dibatasi, dari semua perangkat. */
  names: ReadonlyMap<string, string>;
  onSave: (patch: GuardSettingsPatch) => Promise<void>;
}) {
  const { t, i18n } = useTranslation();
  const native = usePlatform().guard.isSupported();
  const undoable = useUndoableAction();
  const installed = useInstalled();
  const [choice, setChoice] = useState('');

  const builtIn = new Set<string>([...DEFAULT_ALLOWED_APPS, ...(installed?.protectedIds ?? [])]);
  const labels = new Map(installed?.apps.map((a) => [a.id, a.label]));
  const label = (id: string) =>
    labels.get(id) ?? allowedNames[id] ?? names.get(id) ?? t('guard.settings.allowedUnnamed');
  const compare = new Intl.Collator(i18n.language).compare;
  const mine = alwaysAllowed.filter((id) => !builtIn.has(id));
  const candidates = (installed?.apps ?? [])
    .filter((a) => !builtIn.has(a.id) && !alwaysAllowed.includes(a.id))
    .sort((a, b) => compare(a.label, b.label));
  const change = (message: string, patch: GuardSettingsPatch) =>
    void undoable(message, ['user_settings'], () => onSave(patch));

  return (
    <Section id="guard-set-allowed" title={t('guard.settings.allowed')}>
      <p className="max-w-[60ch] text-sm text-muted-foreground">
        {t(native ? 'guard.settings.allowedHint' : 'guard.settings.allowedOther')}
      </p>
      {mine.length > 0 ? (
        <ul className="mt-4 divide-y border-y">
          {mine.map((id) => (
            <ListRow
              key={id}
              title={<span className="wrap-break-word">{label(id)}</span>}
              control={
                <Button
                  variant="ghost"
                  size="icon"
                  className="-my-2 -mr-3 text-muted-foreground"
                  aria-label={t('guard.settings.allowedRemove', { app: label(id) })}
                  onClick={() =>
                    change(t('guard.settings.allowedRemoved', { app: label(id) }), {
                      alwaysAllowed: alwaysAllowed.filter((other) => other !== id),
                    })
                  }
                >
                  <X aria-hidden="true" strokeWidth={1.75} />
                </Button>
              }
            />
          ))}
        </ul>
      ) : null}
      {candidates.length > 0 ? (
        <div className="mt-4 flex items-end gap-3">
          <SelectField
            className="flex-1"
            label={t('guard.settings.allowedAdd')}
            value={choice}
            onChange={setChoice}
          >
            <option value="">{t('guard.settings.allowedPick')}</option>
            {candidates.map((app) => (
              <option key={app.id} value={app.id}>
                {app.label}
              </option>
            ))}
          </SelectField>
          <Button
            variant="outline"
            disabled={choice === ''}
            onClick={() => {
              setChoice('');
              change(t('guard.settings.allowedAdded', { app: label(choice) }), {
                alwaysAllowed: [...alwaysAllowed, choice],
                allowedNames: { [choice]: label(choice) },
              });
            }}
          >
            {t('guard.settings.allowedAddButton')}
          </Button>
        </div>
      ) : null}
    </Section>
  );
}
