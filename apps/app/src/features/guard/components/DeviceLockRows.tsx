import { Button, ConfirmDialog, ListRow, ROW_LINK_CLASS, Section, Switch } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatMinutesLong } from '@/shared/format-minutes';
import { RowArrow } from '@/shared/RowArrow';
import type { BackState } from '@/shared/use-back-to';
import { useDeviceLock } from '../lib/use-device-lock';
import { LockNotice } from './LockNotice';

/** Nyala atau mati kunci di perangkat ini. Mematikannya ditanya dulu: ada potongannya (04 §2.4). */
export function DeviceLockRows({
  limited,
  penalty,
  back,
}: {
  /** Banyaknya aplikasi yang dibatasi di perangkat ini. */
  limited: number;
  /** Menit yang dipotong besok bila kuncinya dimatikan. */
  penalty: number;
  back: BackState;
}) {
  const { t } = useTranslation();
  const { state, turnOn, turnOff } = useDeviceLock();
  const [asking, setAsking] = useState(false);
  const on = state !== null && state !== 'off';
  return (
    <Section id="guard-set-device" title={t('guard.settings.device')}>
      {limited > 0 && (state === 'noPermission' || state === 'stalled') ? (
        <div className="mb-4">
          <LockNotice {...{ state, turnOn }} />
        </div>
      ) : null}
      <ul className="divide-y border-t">
        {limited === 0 ? (
          <ListRow
            align="center"
            title={t('guard.settings.deviceSwitch')}
            note={t('guard.apps.emptyTitle')}
            trailing={
              <Button asChild variant="outline">
                <Link to="/guard/setup" state={back}>
                  {t('guard.apps.pick')}
                </Link>
              </Button>
            }
          />
        ) : (
          <>
            <ListRow
              title={t('guard.settings.deviceSwitch')}
              note={t(on ? 'guard.settings.deviceOn' : 'guard.settings.deviceOff')}
              control={
                <Switch
                  checked={on}
                  aria-label={t('guard.settings.deviceSwitch')}
                  onCheckedChange={(next) => (next ? turnOn() : setAsking(true))}
                />
              }
            />
            {state === 'on' ? (
              <ListRow
                title={
                  <Link to="/guard/setup?step=test" state={back} className={ROW_LINK_CLASS}>
                    {t('guard.settings.test')}
                  </Link>
                }
                control={<RowArrow />}
              />
            ) : null}
          </>
        )}
      </ul>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={t('guard.settings.stopTitle')}
        description={t('guard.settings.stopDescription', { time: formatMinutesLong(penalty, t) })}
        confirmLabel={t('guard.settings.stopConfirm')}
        cancelLabel={t('guard.settings.cancel')}
        destructive
        onConfirm={turnOff}
      />
    </Section>
  );
}
