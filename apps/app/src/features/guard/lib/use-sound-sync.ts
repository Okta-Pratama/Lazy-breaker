import { buildSoundConfig, SOUND_HORIZON_DAYS } from '@lazy-breaker/core';
import { useEffect, useState } from 'react';
import { useData } from '@/app/data/data-context';
import { useGuardSettings } from '@/app/data/guard-settings';
import { usePlatform } from '@/app/use-platform';
import { computeAll, useScheduleContext, useScheduleRows } from '@/features/schedule';

/** Kunci Dexie `kv`: konfigurasi terakhir yang dikirim ke HP ini. */
export const SOUND_APPLIED_KEY = 'sound-config-applied';
const DAY = 24 * 3_600_000;
const DEBOUNCE_MS = 1_000;
const REFRESH_MS = 30 * 60_000;

/**
 * Mengirim jam senyap ke HP setiap jadwal atau pengaturannya berubah, saat aplikasi dibuka lagi,
 * dan berkala. Setelah itu Android menjalankannya sendiri walau aplikasi ditutup.
 */
export function useSoundSync(): void {
  const { db } = useData();
  const { soundMode } = usePlatform();
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  const settings = useGuardSettings()?.autoSilence;
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!rows || !ctx || !settings) return;
    const send = async () => {
      const now = new Date();
      // Mulai dari kemarin: jadwal yang sedang berjalan perlu jam mulai aslinya.
      const range = {
        start: new Date(now.getTime() - DAY),
        end: new Date(now.getTime() + SOUND_HORIZON_DAYS * DAY),
      };
      const occurrences = settings.enabled ? computeAll(rows, ctx, range) : [];
      const config = buildSoundConfig({ now, occurrences, settings });
      // Izin ikut dibandingkan: begitu diberikan, jadwal yang sedang berjalan langsung senyap.
      const value = JSON.stringify([await soundMode.hasAccess(), config]);
      if ((await db.kv.get(SOUND_APPLIED_KEY))?.value === value) return;
      await soundMode.applyConfig(config);
      await db.kv.put({ key: SOUND_APPLIED_KEY, value });
    };
    const timer = setTimeout(() => {
      send().catch((error: unknown) => console.warn('Sinkron senyap otomatis gagal', error));
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [db, soundMode, rows, ctx, settings, tick]);

  useEffect(() => {
    const again = () => setTick((n) => n + 1);
    const onVisible = () => document.visibilityState === 'visible' && again();
    const interval = setInterval(again, REFRESH_MS);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
}
