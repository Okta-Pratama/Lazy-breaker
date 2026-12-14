import { useEffect } from 'react';
import { useRepository, useSyncStatus } from '@/app/data/hooks';
import { syncRollovers } from '../lib/actions';
import { useFinance } from '../lib/use-finance';

const DEBOUNCE_MS = 1500;

/**
 * Menulis penutupan periode (12 §4) yang dihitung dari data. Hanya baris yang berubah ditulis,
 * jadi setelah tulisan pertama hitungan ulang menghasilkan diff kosong (tidak berulang).
 *
 * Hanya menulis setelah sinkron selesai dan antrean kosong: data lokal yang belum lengkap (tarik
 * pertama per tabel, perubahan yang belum terkirim) akan menghasilkan penutupan yang salah lalu
 * menimpa baris benar di server. Tampilan tidak menunggu ini karena menghitung sendiri.
 */
export function FinanceSync() {
  const state = useFinance();
  const repo = useRepository('finance_transfers');
  const sync = useSyncStatus();
  const settled = sync.state === 'idle' && sync.lastSyncedAt !== null && sync.pending === 0;
  useEffect(() => {
    if (!state?.settings.enabled || !repo || !settled) return;
    const timer = setTimeout(() => {
      syncRollovers(repo, state.timeline.rollovers, state.rows.transfers).catch((error: unknown) =>
        console.warn('Penutupan periode Keuangan gagal ditulis', error),
      );
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [state, repo, settled]);
  return null;
}
