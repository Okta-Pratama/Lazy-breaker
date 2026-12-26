import { useLiveRows } from '@lazy-breaker/db';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useSyncStatus } from '@/app/data/hooks';
import { useNow } from '@/features/schedule';
import { useOnline } from '@/shared/use-online';
import { formatRelative } from './format-relative';

export type SaveState = 'saved' | 'saving' | 'waiting' | 'retry' | 'stale' | 'never';

/**
 * Apakah data di perangkat ini sudah ada di akun. Tanpa internet selalu "menunggu", apa pun hasil
 * sinkron terakhir; yang sedang mengunduh tetap "tersimpan" supaya tulisannya tidak berkedip.
 */
export function useSaveState() {
  const { t, i18n } = useTranslation();
  const { db } = useData();
  const online = useOnline();
  const { state: sync, lastSyncedAt } = useSyncStatus();
  const pending = useLiveRows(() => db.outbox.count(), [db]) ?? 0;
  const rejected = useLiveRows(() => db.outbox_dead.count(), [db]) ?? 0;
  useNow(); // "2 menit yang lalu" ikut bertambah selama halaman terbuka.

  let state: SaveState = lastSyncedAt ? 'saved' : 'never';
  if (!online || sync === 'offline') state = 'waiting';
  // Gagal tanpa ada yang menunggu dikirim = yang gagal mengambil data dari perangkat lain.
  else if (sync === 'error') state = pending > 0 ? 'retry' : 'stale';
  else if (pending > 0 || (sync === 'syncing' && !lastSyncedAt)) state = 'saving';
  const when = lastSyncedAt ? formatRelative(lastSyncedAt, i18n.language, t) : null;
  return { state, when, pending, rejected, busy: sync === 'syncing' };
}
