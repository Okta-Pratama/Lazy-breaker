import type { Occurrence } from './occurrences';

export type NotificationChannel = 'jadwal' | 'sholat' | 'rangkaian' | 'uang' | 'tugas';
/** `finish` menandai tugasnya selesai, `paid` membuka catatan uang keluar untuk tagihannya. */
export type NotificationAction = 'done' | 'snooze' | 'skip' | 'finish' | 'paid';

/**
 * Satu notifikasi terencana. Teks akhir dirakit aplikasi lewat i18n; core hanya memberi data.
 * `id` stabil (hash kunci kejadian + offset) agar penjadwalan ulang menimpa, bukan menggandakan.
 */
export interface NotificationPlanItem {
  id: number;
  occurrenceKey: string;
  kind:
    | Occurrence['kind']
    | 'keepalive'
    | 'card'
    | 'finance_payday'
    | 'finance_bill'
    | 'finance_evening';
  channel: NotificationChannel;
  title: string;
  /** Menit sebelum mulai (0 = tepat saat mulai). */
  offsetMinutes: number;
  /** Waktu tampil, ISO UTC. */
  at: string;
  /** Mulai kejadian, ISO UTC. */
  startsAt: string;
  durationMinutes: number;
  /** Khusus langkah rangkaian: judul langkah (atau event utama) berikutnya. */
  nextTitle?: string;
  /** Khusus tagihan yang nominalnya tetap. */
  amount?: number;
  actions: NotificationAction[];
}

export const KEEPALIVE_KEY = 'app:keepalive';
const KEEPALIVE_DAYS = 12;
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** FNV-1a 32-bit dipotong ke 31-bit positif (batas id notifikasi Android = int). */
export function notificationId(occurrenceKey: string, offsetMinutes: number): number {
  const text = `${occurrenceKey}:${offsetMinutes}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash & 0x7fffffff || 1;
}

function channelOf(o: Occurrence): NotificationChannel {
  if (o.kind === 'prayer') return 'sholat';
  if (o.kind === 'step') return 'rangkaian';
  return 'jadwal';
}

/** Judul berikutnya dalam rangkaian: langkah sesudahnya pada tanggal sama, atau event utamanya. */
function nextInChain(step: Occurrence, all: readonly Occurrence[]): string | undefined {
  const siblings = all
    .filter(
      (o) =>
        o.date === step.date &&
        (o.anchorEventId === step.anchorEventId || o.eventId === step.anchorEventId),
    )
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  const index = siblings.findIndex((o) => o.key === step.key);
  return index >= 0 ? siblings[index + 1]?.title : undefined;
}

/**
 * Rencana notifikasi deterministik untuk `horizonDays` ke depan (03 §6). Kejadian di `doneKeys`
 * (sudah di-check-in) dilewati. Ditambah satu pengingat "buka aplikasi" di hari ke-12, karena
 * rencana hanya diperbarui saat aplikasi dibuka.
 */
export function planNotifications(
  occurrences: readonly Occurrence[],
  opts: { now: Date; horizonDays: number; doneKeys?: ReadonlySet<string> },
): NotificationPlanItem[] {
  const now = opts.now.getTime();
  const horizon = now + opts.horizonDays * DAY;
  const items: NotificationPlanItem[] = [];

  for (const o of occurrences) {
    if (opts.doneKeys?.has(o.key)) continue;
    const nextTitle = o.kind === 'step' ? nextInChain(o, occurrences) : undefined;
    for (const offset of new Set(o.reminderOffsets)) {
      const at = o.start.getTime() - offset * MINUTE;
      if (at <= now || at > horizon) continue;
      items.push({
        id: notificationId(o.key, offset),
        occurrenceKey: o.key,
        kind: o.kind,
        channel: channelOf(o),
        title: o.title,
        offsetMinutes: offset,
        at: new Date(at).toISOString(),
        startsAt: o.start.toISOString(),
        durationMinutes: Math.round((o.end.getTime() - o.start.getTime()) / MINUTE),
        ...(nextTitle ? { nextTitle } : {}),
        // Rapat tidak punya check-in: kehadirannya dijawab ke tim.
        actions: o.meeting ? [] : ['done', 'snooze', 'skip'],
      });
    }
  }

  const keepalive = now + KEEPALIVE_DAYS * DAY;
  if (keepalive <= horizon) {
    items.push({
      id: notificationId(KEEPALIVE_KEY, 0),
      occurrenceKey: KEEPALIVE_KEY,
      kind: 'keepalive',
      channel: 'jadwal',
      title: '',
      offsetMinutes: 0,
      at: new Date(keepalive).toISOString(),
      startsAt: new Date(keepalive).toISOString(),
      durationMinutes: 0,
      actions: [],
    });
  }

  return items.sort((a, b) => a.at.localeCompare(b.at) || a.id - b.id);
}
