import {
  mergeNotices,
  noticeReadSchema,
  noticeSchema,
  type Notice,
  type NoticeRead,
} from '@lazy-breaker/core';
import { useLiveRows, type LazyBreakerDb } from '@lazy-breaker/db';
import { useData } from './data-context';

/**
 * Catatan pengingat dan tanda sudah dibaca, disimpan di perangkat ini saja (About #264). Di
 * `app/data` karena ditulis Jadwal dan dibaca halaman Pemberitahuan.
 */
export const NOTICE_LOG_KEY = 'notices.log';
export const NOTICE_READ_KEY = 'notices.read';

const parseLog = (raw: unknown): Notice[] => {
  const parsed = noticeSchema.array().safeParse(raw);
  return parsed.success ? parsed.data : [];
};
const parseRead = (raw: unknown): NoticeRead | null => {
  const parsed = noticeReadSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
};

/** Dipanggil setiap rencana pengingat dihitung, juga saat izin notifikasi belum diberikan. */
export async function recordNotices(
  db: LazyBreakerDb,
  planned: readonly Notice[],
  now: Date,
): Promise<void> {
  await db.transaction('rw', db.kv, async () => {
    const stored = parseLog((await db.kv.get(NOTICE_LOG_KEY))?.value);
    await db.kv.put({ key: NOTICE_LOG_KEY, value: mergeNotices(stored, planned, now) });
    // Pertama kali: riwayat tim yang sudah lama tidak ikut dihitung sebagai belum dibaca.
    if (!parseRead((await db.kv.get(NOTICE_READ_KEY))?.value)) {
      await db.kv.put({ key: NOTICE_READ_KEY, value: { before: now.toISOString(), ids: [] } });
    }
  });
}

export async function markNoticeRead(db: LazyBreakerDb, id: string): Promise<void> {
  await db.transaction('rw', db.kv, async () => {
    const read = parseRead((await db.kv.get(NOTICE_READ_KEY))?.value);
    if (!read || read.ids.includes(id)) return;
    await db.kv.put({ key: NOTICE_READ_KEY, value: { ...read, ids: [...read.ids, id] } });
  });
}

export async function markAllNoticesRead(db: LazyBreakerDb, now: Date): Promise<void> {
  await db.kv.put({ key: NOTICE_READ_KEY, value: { before: now.toISOString(), ids: [] } });
}

export function useNoticeLog(): { log: Notice[]; read: NoticeRead | null } | undefined {
  const { db } = useData();
  return useLiveRows(async () => {
    const [log, read] = await db.kv.bulkGet([NOTICE_LOG_KEY, NOTICE_READ_KEY]);
    return { log: parseLog(log?.value), read: parseRead(read?.value) };
  }, [db]);
}
