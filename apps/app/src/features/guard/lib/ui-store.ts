import { create } from 'zustand';

/** Sesi yang diakhiri Guard karena aplikasi terbatas dibuka (04 §2.7). */
export interface InterruptedSession {
  activityTypeId: string;
  activityName: string;
  appName: string;
  at: string;
}

interface GuardUiState {
  interrupted: InterruptedSession | null;
  setInterrupted: (value: InterruptedSession | null) => void;
}

export const useGuardUi = create<GuardUiState>()((set) => ({
  interrupted: null,
  setInterrupted: (interrupted) => set({ interrupted }),
}));
