import {
  HISTORY_SIZE,
  isCorrection,
  replyAsHistory,
  type AssistantReply,
  type AssistantRequest,
  type MoneyDraft,
} from '@lazy-breaker/core';
import { create } from 'zustand';

/** Jawaban tanpa rancangan; tulisannya di i18n `assistant.say`. */
export type SayKey =
  | 'noAmount'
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
  | { kind: 'ask'; reply: Extract<AssistantReply, { type: 'ask' }>; photo: string | null }
  | { kind: 'say'; key: SayKey; retry: { text: string; photo: string | null } | null }
);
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
  patchDraft: (id: number, patch: Partial<Extract<ThreadEntry, { kind: 'draft' }>>) => void;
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
  dropFailed: () =>
    set((s) => {
      const last = s.entries.at(-1);
      return last?.kind === 'say' && last.retry ? { entries: s.entries.slice(0, -2) } : s;
    }),
  setThinking: (thinking) => set({ thinking }),
}));

/** Rancangan yang belum dijawab dan sedang dibetulkan lewat pesan ini ("bukan, 90rb"). */
export function correctedDraft(entries: readonly ThreadEntry[], text: string) {
  if (!isCorrection(text)) return undefined;
  const last = entries.findLast((e) => e.kind === 'draft');
  return last?.kind === 'draft' && last.state === 'open' ? last : undefined;
}

/**
 * Pesan terakhir yang masih ada hubungannya. Catatan baru berdiri sendiri: mengirim percakapan
 * sebelumnya hanya menambah biaya dan membingungkan AI.
 */
export function historyFor(
  entries: readonly ThreadEntry[],
  text: string,
  pocketIds: readonly string[],
): AssistantRequest['history'] {
  if (entries.at(-1)?.kind !== 'ask' && !correctedDraft(entries, text)) return [];
  return entries
    .flatMap((e): AssistantRequest['history'] => {
      if (e.kind === 'me') return [{ role: 'user', text: e.text || '(photo)' }];
      if (e.kind === 'ask') return [{ role: 'assistant', text: replyAsHistory(e.reply) }];
      if (e.kind === 'say') return [];
      const { pocketId, ...draft } = e.draft;
      const at = pocketId === null ? -1 : pocketIds.indexOf(pocketId);
      const pocket = at < 0 ? null : at;
      return [{ role: 'assistant', text: replyAsHistory({ type: 'draft', ...draft, pocket }) }];
    })
    .slice(-HISTORY_SIZE);
}
