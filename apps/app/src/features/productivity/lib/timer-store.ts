import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeLocalStorage } from '@/app/stores/ui-store';

/**
 * Keadaan timer yang hanya milik perangkat ini (05 §3): kapan dijeda, kapan terakhir berinteraksi,
 * dan kapan pengguna menjawab "masih jalan". Baris sesi di database tetap sumber kebenaran.
 */
export interface TimerLocal {
  pausedAt: string | null;
  confirmedAt: string | null;
  lastInteractionAt: string | null;
  /** Idle terdeteksi sejak (input terakhir); belum dijawab lewat dialog (11 §5.3). */
  idleFrom?: string | null;
  /** Kapan pengguna kembali dari idle; dialog tampil saat ini terisi. */
  idleReturnedAt?: string | null;
}

export interface StartRequest {
  cardId: string | null;
  activityTypeId: string | null;
  spaceId: string | null;
  /** Dari tombol ▶ kartu yang sudah punya jenis: langsung mulai tanpa lembar pilihan. */
  immediate: boolean;
  /** "Sedang mengerjakan apa?" (bar catatan waktu / ▶ lanjutkan entri). */
  note?: string | null;
}

interface TimerState {
  local: Record<string, TimerLocal>;
  startRequest: StartRequest | null;
  finishOpen: boolean;
  /** Pilihan "Ingatkan istirahat", berlaku untuk semua cara memulai timer di perangkat ini. */
  breaks: boolean;
  patchLocal: (sessionId: string, patch: Partial<TimerLocal>) => void;
  clearLocal: (sessionId: string) => void;
  requestStart: (request: StartRequest) => void;
  clearStartRequest: () => void;
  setFinishOpen: (open: boolean) => void;
  setBreaks: (on: boolean) => void;
}

const EMPTY: TimerLocal = { pausedAt: null, confirmedAt: null, lastInteractionAt: null };

export const useTimerStore = create<TimerState>()(
  persist(
    (set) => ({
      local: {},
      startRequest: null,
      finishOpen: false,
      breaks: false,
      patchLocal: (sessionId, patch) =>
        set((s) => ({
          local: { ...s.local, [sessionId]: { ...EMPTY, ...s.local[sessionId], ...patch } },
        })),
      clearLocal: (sessionId) =>
        set((s) => {
          return {
            local: Object.fromEntries(Object.entries(s.local).filter(([id]) => id !== sessionId)),
          };
        }),
      requestStart: (request) => set({ startRequest: request }),
      clearStartRequest: () => set({ startRequest: null }),
      setFinishOpen: (finishOpen) => set({ finishOpen }),
      setBreaks: (breaks) => set({ breaks }),
    }),
    {
      name: 'lb-timer',
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (s) => ({ local: s.local, breaks: s.breaks }),
    },
  ),
);

export function localOf(
  state: Record<string, TimerLocal>,
  sessionId: string | undefined,
): TimerLocal {
  return (sessionId && state[sessionId]) || EMPTY;
}
