import { create } from 'zustand';

/**
 * Status timer saya untuk status langsung ruang tim (11-fitur-tim §5.2). Ditulis TimerHost
 * (produktif), dibaca SpaceLiveHost (ruang). Ada di lapisan app agar dua fitur itu tidak saling
 * mengimpor. Tidak disimpan: status langsung memang sementara.
 */
export interface MyTimerPresence {
  spaceId: string;
  cardId: string | null;
  startedAt: string;
  idle: boolean;
}

interface MyPresenceState {
  timer: MyTimerPresence | null;
  setTimer: (timer: MyTimerPresence | null) => void;
}

export const useMyPresenceStore = create<MyPresenceState>()((set) => ({
  timer: null,
  setTimer: (timer) => set({ timer }),
}));
