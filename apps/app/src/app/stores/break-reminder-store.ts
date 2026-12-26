import type { PlannedNotification } from '@lazy-breaker/platform';
import { create } from 'zustand';

/**
 * Pengingat istirahat dari timer yang sedang berjalan. Ditulis TimerHost (Produktif), dibaca rencana
 * notifikasi (Jadwal), karena platform hanya menerima satu rencana utuh. Ada di lapisan app supaya
 * dua fitur itu tidak saling mengimpor.
 */
interface BreakReminderState {
  items: readonly PlannedNotification[];
  setItems: (items: readonly PlannedNotification[]) => void;
}

export const useBreakReminderStore = create<BreakReminderState>()((set) => ({
  items: [],
  setItems: (items) => set({ items }),
}));
