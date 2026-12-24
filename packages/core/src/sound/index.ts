import { z } from 'zod';
import type { Occurrence } from '../schedule';
import type { GuardSettings, QuietMode } from '../schemas';

export type AutoSilenceSettings = GuardSettings['autoSilence'];

/** Bentuk baru wajib menaikkan angka ini; Kotlin menolak versi yang tidak dikenalnya. */
export const SOUND_CONFIG_VERSION = 1;
/** Jadwal dikirim seminggu ke depan supaya tetap jalan walau aplikasi lama tidak dibuka. */
export const SOUND_HORIZON_DAYS = 7;

const iso = z.iso.datetime({ offset: true });

/** Kontrak TS ↔ Kotlin (`sound/SoundConfig.kt`). */
export const soundConfigSchema = z.object({
  version: z.literal(SOUND_CONFIG_VERSION),
  /** Urut dan tidak bertumpuk: native cukup melihat satu jam senyap pada satu waktu. */
  windows: z.array(z.object({ start: iso, end: iso, mode: z.enum(['vibrate', 'silent']) })),
  allowStarredCalls: z.boolean(),
  allowRepeatCallers: z.boolean(),
});
export type SoundConfig = z.infer<typeof soundConfigSchema>;

export interface SoundWindow {
  start: Date;
  end: Date;
  mode: QuietMode;
}

/** Suara HP selama satu kejadian; `null` = dibiarkan. Pilihan per jadwal mengalahkan kategori. */
export function soundModeFor(
  occurrence: Pick<Occurrence, 'eventId' | 'category' | 'allDay'>,
  settings: AutoSilenceSettings,
): QuietMode | null {
  const own = occurrence.eventId ? settings.events[occurrence.eventId] : undefined;
  if (own) return own === 'normal' ? null : own;
  // "Ulang tahun" sepanjang hari tidak boleh membungkam HP seharian.
  if (occurrence.allDay) return null;
  return settings.categories[occurrence.category] ?? null;
}

/**
 * Jam senyap yang belum lewat, urut, tanpa tumpang tindih; yang paling senyap menang. Sertakan juga
 * kejadian yang baru saja selesai: jam mulai gabungannya tidak boleh bergeser, karena native mengenali
 * jam senyap yang sedang berjalan dari situ.
 */
export function soundWindows(
  occurrences: readonly Occurrence[],
  settings: AutoSilenceSettings,
  now: Date,
): SoundWindow[] {
  const quiet = occurrences.flatMap((o) => {
    const mode = o.end > o.start ? soundModeFor(o, settings) : null;
    return mode ? [{ start: o.start.getTime(), end: o.end.getTime(), mode }] : [];
  });
  const edges = [...new Set(quiet.flatMap((q) => [q.start, q.end]))].sort((a, b) => a - b);
  const windows: SoundWindow[] = [];
  edges.slice(0, -1).forEach((start, i) => {
    const end = edges[i + 1] ?? start;
    const active = quiet.filter((q) => q.start <= start && q.end >= end);
    if (active.length === 0) return;
    const mode = active.some((q) => q.mode === 'silent') ? 'silent' : 'vibrate';
    const last = windows.at(-1);
    if (last && last.mode === mode && last.end.getTime() === start) last.end = new Date(end);
    else windows.push({ start: new Date(start), end: new Date(end), mode });
  });
  return windows.filter((w) => w.end > now);
}

export function buildSoundConfig(input: {
  now: Date;
  occurrences: readonly Occurrence[];
  settings: AutoSilenceSettings;
}): SoundConfig {
  const { settings } = input;
  return {
    version: SOUND_CONFIG_VERSION,
    windows: settings.enabled
      ? soundWindows(input.occurrences, settings, input.now).map((w) => ({
          start: w.start.toISOString(),
          end: w.end.toISOString(),
          mode: w.mode,
        }))
      : [],
    allowStarredCalls: settings.allowStarredCalls,
    allowRepeatCallers: settings.allowRepeatCallers,
  };
}
