import {
  HISTORY_SIZE,
  isCorrection,
  replyAsHistory,
  type AssistantRequest,
  type MoneyDraft,
  type PlanDraft,
} from '@lazy-breaker/core';
import { create } from 'zustand';

/** Jawaban tanpa rancangan; tulisannya di i18n `assistant.say`. */
export type SayKey =
  | 'noAmount'
  | 'setupFinance'
  | 'cannotDelete'
  | 'cannotChange'
  | 'cannot'
  | 'other'
  | 'unclear'
  | 'too_many'
  | 'not_money'
  | 'unreadable'
  | 'photoSaved'
  | 'offline'
  | 'error'
  | 'not_ready'
  | 'bad_key'
  | 'no_balance'
  | 'wrong_clock'
  | 'no_consent'
  | 'off'
  | 'budget'
  | 'photos'
  | 'messages';

/** Halaman yang ditawarkan di bawah jawaban, mis. tempat menghapusnya sendiri. */
export type SayPage = 'tasks' | 'schedule' | 'alarms' | 'finance';

/** Satu baris rancangan; `columnId` hanya untuk tugas. */
export type PlanRow = PlanDraft & { key: number; columnId: string | null };

/** `text` = yang dibaca; `label` = yang tertulis di tombol dan di percakapan. */
export interface AskOption {
  label: string;
  text: string;
}

export type ThreadEntry = { id: number } & (
  | { kind: 'me'; text: string; photo: string | null }
  | {
      kind: 'draft';
      draft: MoneyDraft;
      photo: string | null;
      byAi: boolean;
      state: 'open' | 'saved' | 'dropped';
      undo: (() => Promise<void>) | null;
    }
  | {
      kind: 'plans';
      rows: PlanRow[];
      state: 'open' | 'saved' | 'dropped';
      undo: (() => Promise<void>) | null;
    }
  | {
      kind: 'ask';
      question: string;
      note: string;
      day: string | null;
      options: AskOption[];
      photo: string | null;
    }
  | {
      kind: 'say';
      key: SayKey;
      retry: { text: string; photo: string | null } | null;
      page: SayPage | null;
    }
);
export type EntryOf<K extends ThreadEntry['kind']> = Extract<ThreadEntry, { kind: K }>;
type NewEntry = ThreadEntry extends infer E
  ? E extends ThreadEntry
    ? Omit<E, 'id'>
    : never
  : never;

interface ThreadState {
  /** Pemilik percakapan ini; akun lain di perangkat yang sama mulai dari kosong. */
  owner: string | null;
  entries: ThreadEntry[];
  /** Menunggu jawaban AI. */
  thinking: boolean;
  start: (owner: string) => void;
  add: (entry: NewEntry) => void;
  patchDraft: (id: number, patch: Partial<EntryOf<'draft'>>) => void;
  patchPlans: (id: number, patch: Partial<EntryOf<'plans'>>) => void;
  /** Buang pesan terakhir yang gagal beserta jawabannya, sebelum dicoba lagi. */
  dropFailed: () => void;
  setThinking: (thinking: boolean) => void;
}

let nextId = 0;

/**
 * Percakapan hanya ada di memori: hilang saat aplikasi ditutup, supaya fotonya memang tidak pernah
 * tersimpan di mana pun.
 */
export const useThread = create<ThreadState>()((set) => ({
  owner: null,
  entries: [],
  thinking: false,
  start: (owner) => set((s) => (s.owner === owner ? s : { owner, entries: [], thinking: false })),
  add: (entry) => {
    nextId += 1;
    const id = nextId;
    set((s) => ({ entries: [...s.entries, { ...entry, id }] }));
  },
  patchDraft: (id, patch) =>
    set((s) => ({
      entries: s.entries.map((e) => (e.id === id && e.kind === 'draft' ? { ...e, ...patch } : e)),
    })),
  patchPlans: (id, patch) =>
    set((s) => ({
      entries: s.entries.map((e) => (e.id === id && e.kind === 'plans' ? { ...e, ...patch } : e)),
    })),
  dropFailed: () =>
    set((s) => {
      const last = s.entries.at(-1);
      return last?.kind === 'say' && last.retry ? { entries: s.entries.slice(0, -2) } : s;
    }),
  setThinking: (thinking) => set({ thinking }),
}));

const CHANGES = /^(?:ubah|ganti|jadikan|jadi|geser|pindah\w*)\b/i;

/** Rancangan yang belum dijawab dan sedang dibetulkan lewat pesan ini ("bukan, 90rb"). */
export function correctedDraft(
  entries: readonly ThreadEntry[],
  text: string,
): EntryOf<'draft'> | EntryOf<'plans'> | undefined {
  const last = entries.findLast((e) => e.kind === 'draft' || e.kind === 'plans');
  if (last?.state !== 'open') return undefined;
  // Yang masih berupa rancangan boleh diubah lewat tulisan; yang sudah tersimpan tidak.
  return isCorrection(text) || (last.kind === 'plans' && CHANGES.test(text)) ? last : undefined;
}

/**
 * Pesan terakhir yang masih ada hubungannya. Catatan baru berdiri sendiri: mengirim percakapan
 * sebelumnya hanya menambah biaya dan membingungkan AI.
 */
export function historyFor(
  entries: readonly ThreadEntry[],
  text: string,
  names: { pocketIds: readonly string[]; columnIds: readonly string[]; plans: boolean },
): AssistantRequest['history'] {
  if (entries.at(-1)?.kind !== 'ask' && !correctedDraft(entries, text)) return [];
  const at = (ids: readonly string[], id: string | null) => {
    const found = id === null ? -1 : ids.indexOf(id);
    return found < 0 ? null : found;
  };
  const said = (reply: Parameters<typeof replyAsHistory>[0]): AssistantRequest['history'] => [
    { role: 'assistant', text: replyAsHistory(reply, names.plans) },
  ];
  return entries
    .flatMap((e): AssistantRequest['history'] => {
      switch (e.kind) {
        case 'me':
          return [{ role: 'user', text: e.text || '(photo)' }];
        case 'ask': {
          const { question, note, day } = e;
          return said({ type: 'ask', question, note, day, options: [] });
        }
        case 'say':
          return [];
        case 'draft': {
          const { pocketId, ...draft } = e.draft;
          return said({ type: 'draft', ...draft, pocket: at(names.pocketIds, pocketId) });
        }
        case 'plans':
          return said({
            type: 'drafts',
            money: [],
            plans: e.rows.map(({ kind, title, day, weekly, time, end, columnId }) => ({
              kind,
              title,
              day,
              weekly,
              time,
              end,
              column: at(names.columnIds, columnId),
            })),
          });
      }
    })
    .slice(-HISTORY_SIZE);
}
