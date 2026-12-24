import {
  computePrayerOccurrences,
  expandMeetings,
  expandOccurrences,
  type GeoPoint,
  type MeetingEntry,
  type Occurrence,
  type ProductivitySettings,
  type Range,
  type RowOf,
  type ScheduleSettings,
} from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useData } from '@/app/data/data-context';
import { useProfile, useRepository } from '@/app/data/hooks';
import { readMeetings } from './meetings';
import {
  parseProductivitySettings,
  parseScheduleSettings,
  updatePrayerCheckins,
  updateScheduleSettings,
  type ScheduleSettingsUpdate,
} from './settings';

export interface ScheduleRows {
  events: RowOf<'events'>[];
  exceptions: RowOf<'event_exceptions'>[];
  checkins: RowOf<'checkins'>[];
  /** Rapat dari semua ruang timku. */
  meetings: MeetingEntry[];
}

/** Baris jadwal lokal yang masih hidup (bukan soft delete). `undefined` = masih memuat. */
export function useScheduleRows(): ScheduleRows | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  return useLiveRows(async () => {
    const [events, exceptions, checkins, meetings] = await Promise.all([
      db.rows('events').toArray(),
      db.rows('event_exceptions').toArray(),
      db.rows('checkins').toArray(),
      readMeetings(db, userId),
    ]);
    return {
      events: events.filter((r) => r.deleted_at === null),
      exceptions: exceptions.filter((r) => r.deleted_at === null),
      checkins: checkins.filter((r) => r.deleted_at === null),
      meetings,
    };
  }, [db, userId]);
}

export interface ScheduleContext {
  timeZone: string;
  dayStart: string;
  location: GeoPoint | null;
  city: string | null;
  /** Akun dibuat; kejadian yang selesai sebelum ini tidak ditanyakan (tidak ada datanya). */
  since: Date | null;
  settings: ScheduleSettings;
  productivity: ProductivitySettings;
  /** Draf onboarding (jam tidur & bangun) yang belum dijadikan event tidur. */
  sleepDraft: { sleepTime: string; wakeTime: string } | null;
}

function readSleepDraft(ui: Record<string, unknown> | undefined) {
  const draft = ui?.onboardingDraft as { sleepTime?: unknown; wakeTime?: unknown } | undefined;
  return typeof draft?.sleepTime === 'string' && typeof draft.wakeTime === 'string'
    ? { sleepTime: draft.sleepTime, wakeTime: draft.wakeTime }
    : null;
}

/** Zona waktu, lokasi sholat, dan pengaturan jadwal pengguna (default lengkap). */
export function useScheduleContext(): ScheduleContext | undefined {
  const { db, session } = useData();
  const profile = useProfile();
  const userId = session?.userId;
  const settingsRow = useLiveRows(
    async () => (userId ? ((await db.rows('user_settings').get(userId)) ?? null) : null),
    [db, userId],
  );
  return useMemo(() => {
    if (profile === undefined || settingsRow === undefined) return undefined;
    const lat = profile?.latitude;
    const lon = profile?.longitude;
    return {
      timeZone: profile?.timezone ?? 'Asia/Jakarta',
      dayStart: profile?.day_start_time ?? '04:00',
      location:
        typeof lat === 'number' && typeof lon === 'number'
          ? { latitude: lat, longitude: lon }
          : null,
      city: profile?.city ?? null,
      since: profile ? new Date(profile.created_at) : null,
      settings: parseScheduleSettings(settingsRow?.schedule),
      productivity: parseProductivitySettings(settingsRow?.productivity),
      sleepDraft: readSleepDraft(settingsRow?.ui),
    };
  }, [profile, settingsRow]);
}

/**
 * Kejadian event + rapat tim + sholat (jika lokasi diketahui) dalam rentang, urut menurut mulai.
 * Rapat yang kujawab "Tidak" tidak mengisi jadwalku; tetap terlihat di jadwal ruang timnya.
 */
export function computeAll(rows: ScheduleRows, ctx: ScheduleContext, range: Range): Occurrence[] {
  const events = expandOccurrences(rows.events, rows.exceptions, range);
  const prayers = ctx.location
    ? computePrayerOccurrences(range, ctx.location, ctx.settings.prayer, ctx.timeZone)
    : [];
  const meetings = expandMeetings(
    rows.meetings.filter((m) => m.answer !== 'no'),
    range,
  );
  return [...events, ...meetings, ...prayers].sort((a, b) => a.start.getTime() - b.start.getTime());
}

/** Kunci kejadian → baris check-in, untuk status di linimasa dan notifikasi. */
export function checkinIndex(
  checkins: readonly RowOf<'checkins'>[],
): Map<string, RowOf<'checkins'>> {
  const map = new Map<string, RowOf<'checkins'>>();
  for (const c of checkins) {
    const key =
      c.source === 'prayer'
        ? `prayer:${c.prayer ?? ''}:${c.occurrence_date}`
        : `${c.event_id ?? ''}:${c.occurrence_date}`;
    map.set(key, c);
  }
  return map;
}

/** Kejadian yang boleh di-check-in: sholat mengikuti pengaturan, dan bukan dari sebelum akun ada. */
export function canCheckIn(o: Occurrence, ctx: ScheduleContext): boolean {
  if (o.meeting || (ctx.since && o.end <= ctx.since)) return false;
  return o.kind !== 'prayer' || ctx.productivity.prayerCheckins;
}

/** Waktu sekarang yang diperbarui berkala (linimasa, hitung mundur). */
export function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

export function useUpdateScheduleSettings(): (update: ScheduleSettingsUpdate) => void {
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const userId = session?.userId;
  return useCallback(
    (update: ScheduleSettingsUpdate) => {
      if (!repo || !userId) return;
      updateScheduleSettings(db, repo, userId, update).catch((error: unknown) => {
        console.warn('Pengaturan jadwal gagal disimpan', error);
      });
    },
    [db, repo, userId],
  );
}

export function useUpdatePrayerCheckins(): (enabled: boolean) => void {
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const userId = session?.userId;
  return useCallback(
    (enabled: boolean) => {
      if (!repo || !userId) return;
      updatePrayerCheckins(db, repo, userId, enabled).catch((error: unknown) => {
        console.warn('Pengaturan check-in sholat gagal disimpan', error);
      });
    },
    [db, repo, userId],
  );
}
