/**
 * Daftar Pemberitahuan (About #264). Pengingat yang dijadwalkan dicatat bersama rencananya, lalu
 * tampil begitu waktunya lewat: aplikasi tidak perlu sedang terbuka saat pengingatnya berbunyi.
 */
import { z } from 'zod';
import { addDays, toLocalDay } from '../time';

export const noticeKindSchema = z.enum(['schedule', 'prayer', 'money', 'task', 'team', 'advice']);
export type NoticeKind = z.infer<typeof noticeKindSchema>;

export const noticeSchema = z.object({
  id: z.string(),
  /** Hal yang diingatkan. Pengingat H-1 dan hari-H punya `id` berbeda, `key` sama. */
  key: z.string(),
  kind: noticeKindSchema,
  title: z.string(),
  body: z.string(),
  /** ISO UTC. */
  at: z.string(),
  href: z.string(),
});
export type Notice = z.infer<typeof noticeSchema>;

export const noticeReadSchema = z.object({
  /** Semua sampai waktu ini sudah dibaca. */
  before: z.string(),
  ids: z.array(z.string()),
});
export type NoticeRead = z.infer<typeof noticeReadSchema>;

export const NOTICE_FILTERS = ['all', 'schedule', 'money', 'work'] as const;
export type NoticeFilter = (typeof NOTICE_FILTERS)[number];

export const NOTICE_KEEP_DAYS = 14;
const DAY = 24 * 60 * 60_000;

/** Awal masa simpan; yang lebih lama tidak ditampilkan lagi. */
export const noticesSince = (now: Date): string =>
  new Date(now.getTime() - NOTICE_KEEP_DAYS * DAY).toISOString();

/**
 * Yang sudah lewat tetap, yang belum diganti rencana terbaru: jadwal yang dihapus atau dipindah
 * sebelum waktunya tidak boleh muncul seolah-olah pernah diingatkan.
 */
export function mergeNotices(
  stored: readonly Notice[],
  planned: readonly Notice[],
  now: Date,
): Notice[] {
  const since = Date.parse(noticesSince(now));
  const past = stored.filter((n) => {
    const at = Date.parse(n.at);
    return at <= now.getTime() && at >= since;
  });
  return [...past, ...planned.filter((n) => Date.parse(n.at) > now.getTime())];
}

/**
 * Jadwal dan sholat hanya berguna pada jamnya. Bila ikut dihitung, angka di lonceng selalu belasan
 * dan yang benar-benar perlu dibuka tidak terlihat.
 */
const WAITS: ReadonlySet<NoticeKind> = new Set(['money', 'task', 'team', 'advice']);

/**
 * Yang sudah waktunya, terbaru di atas, satu baris untuk tiap hal. Jadwal dan sholat yang lebih lama
 * dari kemarin dilewati: lima sholat sehari akan menenggelamkan tagihan dan kabar tim.
 */
export function dueNotices(list: readonly Notice[], now: Date, timeZone: string): Notice[] {
  const seen = new Set<string>();
  return list
    .filter((n) => Date.parse(n.at) <= now.getTime())
    .filter((n) => WAITS.has(n.kind) || noticeDay(n.at, now, timeZone) !== 'earlier')
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .filter((n) => {
      if (seen.has(n.key)) return false;
      seen.add(n.key);
      return true;
    });
}

export function isUnread(notice: Notice, read: NoticeRead): boolean {
  return (
    WAITS.has(notice.kind) &&
    Date.parse(notice.at) > Date.parse(read.before) &&
    !read.ids.includes(notice.id)
  );
}

const IN_FILTER: Readonly<Record<Exclude<NoticeFilter, 'all'>, readonly NoticeKind[]>> = {
  schedule: ['schedule', 'prayer'],
  money: ['money'],
  work: ['task', 'team'],
};

export function filterNotices(list: readonly Notice[], filter: NoticeFilter): Notice[] {
  return filter === 'all' ? [...list] : list.filter((n) => IN_FILTER[filter].includes(n.kind));
}

export const countUnread = (
  list: readonly Notice[],
  read: NoticeRead,
  filter: NoticeFilter,
): number => filterNotices(list, filter).filter((n) => isUnread(n, read)).length;

export interface NoticeGroups {
  /** Belum dibaca. */
  fresh: Notice[];
  /** Jadwal dan sholat: cukup satu baris kecil, tidak pernah menunggu dibaca. */
  schedule: Notice[];
  /** Sudah dibaca. */
  past: Notice[];
}

/** Dikelompokkan menurut yang perlu dibuka lebih dulu, urutan di dalamnya tetap (About #269). */
export function groupNotices(list: readonly Notice[], read: NoticeRead): NoticeGroups {
  const waits = list.filter((n) => WAITS.has(n.kind));
  return {
    fresh: waits.filter((n) => isUnread(n, read)),
    schedule: list.filter((n) => !WAITS.has(n.kind)),
    past: waits.filter((n) => !isUnread(n, read)),
  };
}

/** Yang disebut di samping kotak surat: uang dulu karena ada tanggalnya, lalu yang terbaru. */
export const noticeToMention = (fresh: readonly Notice[]): Notice | undefined =>
  fresh.find((n) => n.kind === 'money') ?? fresh[0];

export type NoticeDay = 'today' | 'yesterday' | 'earlier';

export function noticeDay(at: string, now: Date, timeZone: string): NoticeDay {
  const day = toLocalDay(new Date(at), timeZone);
  const today = toLocalDay(now, timeZone);
  if (day >= today) return 'today';
  return day === addDays(today, -1) ? 'yesterday' : 'earlier';
}
