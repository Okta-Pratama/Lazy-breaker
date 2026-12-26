import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { usePlatform } from '@/app/use-platform';
import { useUndoStore } from '@/shared/undo-store';
import { useNativeGuard, type NativeGuardState } from './use-guard-data';

/** `stalled`: dinyalakan, tetapi dihentikan sistem (biasanya penghemat baterai). */
export type LockState = 'on' | 'off' | 'stalled' | 'noPermission';

export function lockState({ status, permissions }: NativeGuardState): LockState {
  if (!status.enabled) return 'off';
  if (!permissions.usageAccess || !permissions.overlay) return 'noPermission';
  return status.running ? 'on' : 'stalled';
}

/** Kuncinya dinyalakan lagi oleh native saat aplikasi dibuka, dan itu perlu waktu sebentar. */
const RESTART_MS = 3_000;

export interface DeviceLock {
  /** `null` = belum terbaca, atau dibuka di web. */
  state: LockState | null;
  turnOn: () => void;
  turnOff: () => void;
}

/** Kunci aplikasi di perangkat ini. */
export function useDeviceLock(): DeviceLock {
  const { t } = useTranslation();
  const { guard } = usePlatform();
  const navigate = useNavigate();
  const show = useUndoStore((s) => s.show);
  const { state: native, refresh } = useNativeGuard();
  const state = native && lockState(native);

  useEffect(() => {
    if (state !== 'stalled') return;
    const timer = setTimeout(refresh, RESTART_MS);
    return () => clearTimeout(timer);
  }, [state, refresh]);

  return {
    state,
    turnOn: () =>
      void guard.start().then(
        () => {
          // Dihentikan penghemat baterai: tanpa membereskan itu, kuncinya segera berhenti lagi.
          if (state === 'stalled' && !native?.permissions.ignoringBatteryOptimizations) {
            void navigate('/guard/setup?step=battery');
            return;
          }
          refresh();
          show({ message: t('guard.lock.turnedOn') });
        },
        // Ditolak karena izinnya kurang: pemasangannya langsung membuka izin itu.
        () => void navigate('/guard/setup'),
      ),
    turnOff: () =>
      void guard.stop().then(() => {
        refresh();
        show({ message: t('guard.lock.turnedOff') });
      }),
  };
}
