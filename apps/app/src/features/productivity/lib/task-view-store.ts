import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeLocalStorage } from '@/app/stores/ui-store';

interface TaskViewState {
  /** Papan yang terakhir dibuka di tiap ruang. */
  boards: Record<string, string>;
  setBoard: (spaceId: string, boardId: string) => void;
}

/** Papan terakhir tiap ruang, diingat di perangkat ini. */
export const useTaskViewStore = create<TaskViewState>()(
  persist(
    (set) => ({
      boards: {},
      setBoard: (spaceId, boardId) => set((s) => ({ boards: { ...s.boards, [spaceId]: boardId } })),
    }),
    {
      name: 'lb-tasks',
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: ({ boards }) => ({ boards }),
    },
  ),
);
