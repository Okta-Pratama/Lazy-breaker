import type { RowOf } from '@lazy-breaker/core';
import { Button, Sheet, SheetContent, SheetDescription, SheetHeader } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRepository } from '@/app/data/hooks';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { formatMinutes } from '@/shared/format-minutes';
import { SheetActions } from '@/shared/SheetActions';
import { useUndoableAction } from '@/shared/use-undoable';
import { PadlockPicture } from '@/shared/pictures/PadlockPicture';
import { capChoices } from '../lib/apps';
import { notifyGuardChanged } from '../lib/use-guard-sync';

type App = RowOf<'guard_apps'>;

/** Batas satu aplikasi per hari, di luar Waktu Santai bersama (04 §2.6). */
export function AppLimitSheet({ app, onClose }: { app: App | undefined; onClose: () => void }) {
  const { t } = useTranslation();
  // Isinya bertahan selama lembarnya bergerak keluar.
  const [shown, setShown] = useState(app);
  if (app && app !== shown) setShown(app);
  return (
    <Sheet open={app !== undefined} onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent>
        {shown ? (
          <>
            <SheetHeader picture={<PadlockPicture />} closeLabel={t('common.close')}>
              {shown.display_name}
            </SheetHeader>
            <SheetDescription className="mt-0">{t('guard.apps.capHint')}</SheetDescription>
            <LimitForm key={shown.id} app={shown} onClose={onClose} />
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function LimitForm({ app, onClose }: { app: App; onClose: () => void }) {
  const { t } = useTranslation();
  const repo = useRepository('guard_apps');
  const undoable = useUndoableAction();
  const [cap, setCap] = useState(app.daily_cap_minutes);
  const label = (minutes: number | null) =>
    minutes === null
      ? t('guard.apps.capNone')
      : minutes === 0
        ? t('guard.apps.capLocked')
        : formatMinutes(minutes, t);

  const save = () => {
    onClose();
    if (!repo || cap === app.daily_cap_minutes) return;
    const name = { app: app.display_name };
    void undoable(
      cap === null
        ? t('guard.apps.capCleared', name)
        : cap === 0
          ? t('guard.apps.capLockedSaved', name)
          : t('guard.apps.capSaved', { ...name, time: formatMinutes(cap, t) }),
      ['guard_apps'],
      () => repo.update(app.id, { daily_cap_minutes: cap }).then(notifyGuardChanged),
    );
  };

  return (
    <>
      <ChoiceGroup
        name="guard-app-cap"
        legend={t('guard.apps.cap')}
        options={capChoices(app.daily_cap_minutes).map((minutes) => ({
          value: String(minutes),
          label: label(minutes),
        }))}
        value={String(cap)}
        onChange={(value) => setCap(value === 'null' ? null : Number(value))}
      />
      <SheetActions>
        <Button size="lg" onClick={save}>
          {t('guard.apps.save')}
        </Button>
      </SheetActions>
    </>
  );
}
