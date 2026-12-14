import type { PresencePayload } from '@lazy-breaker/core';
import { create } from 'zustand';

/** Status langsung per ruang dari Realtime (sementara, tidak disimpan). */
export interface SpaceLiveState {
  list: PresencePayload[];
  connected: boolean;
}

interface LiveStore {
  bySpace: Record<string, SpaceLiveState>;
  setPresence: (spaceId: string, list: PresencePayload[]) => void;
  setConnected: (spaceId: string, connected: boolean) => void;
  forget: (spaceId: string) => void;
}

const EMPTY: SpaceLiveState = { list: [], connected: false };

export const useSpaceLiveStore = create<LiveStore>()((set) => ({
  bySpace: {},
  setPresence: (spaceId, list) =>
    set((s) => ({
      bySpace: { ...s.bySpace, [spaceId]: { ...(s.bySpace[spaceId] ?? EMPTY), list } },
    })),
  setConnected: (spaceId, connected) =>
    set((s) => ({
      bySpace: { ...s.bySpace, [spaceId]: { ...(s.bySpace[spaceId] ?? EMPTY), connected } },
    })),
  forget: (spaceId) =>
    set((s) => ({
      bySpace: Object.fromEntries(Object.entries(s.bySpace).filter(([id]) => id !== spaceId)),
    })),
}));

export function liveOf(state: Record<string, SpaceLiveState>, spaceId: string): SpaceLiveState {
  return state[spaceId] ?? EMPTY;
}
