import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeLocalStorage } from '@/app/stores/ui-store';

export type TaskShow = 'list' | 'board';

interface TaskViewState {
  /** Tab Tugas di Produktif: daftar tugasku atau papan. */
  show: TaskShow;
  /** Papan yang terakhir dibuka di tiap ruang. */
  boards: Record<string, string>;
  setShow: (show: TaskShow) => void;
  setBoard: (spaceId: string, boardId: string) => void;
}

/** Pilihan tampilan tugas, diingat di perangkat ini. */
export const useTaskViewStore = create<TaskViewState>()(
  persist(
    (set) => ({
      show: 'list',
      boards: {},
      setShow: (show) => set({ show }),
      setBoard: (spaceId, boardId) => set((s) => ({ boards: { ...s.boards, [spaceId]: boardId } })),
    }),
    {
      name: 'lb-tasks',
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: ({ show, boards }) => ({ show, boards }),
    },
  ),
);
