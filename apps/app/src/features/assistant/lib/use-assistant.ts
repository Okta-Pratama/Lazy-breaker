import {
  canAsk,
  hasAmount,
  photosLeft,
  readSentence,
  type AssistantReply,
  type AssistantRequest,
  type AssistantStatus,
} from '@lazy-breaker/core';
import type { AssistantAnswer } from '@lazy-breaker/db';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import type { MoneyDrafts } from '@/features/finance';
import { useIsAppAdmin } from '@/app/data/use-app-admin';
import { useOnline } from '@/shared/use-online';
import { correctedDraft, historyFor, useThread, type SayKey } from './thread';

const statusKey = (userId: string | undefined) => ['assistant-status', userId];

/** Sisa jatah hari ini; `undefined` saat memuat atau tanpa internet. */
export function useAssistantStatus(): AssistantStatus | undefined {
  const { assistant, session } = useData();
  const online = useOnline();
  return useQuery({
    queryKey: statusKey(session?.userId),
    queryFn: () => assistant.status(),
    enabled: online && Boolean(session?.userId),
    retry: false,
  }).data;
}

/** Alasan pesan ini tidak bisa dikirim ke AI. */
function restKey(status: AssistantStatus, photo: boolean): SayKey {
  if (!status.enabled) return 'off';
  if (status.budgetReached) return 'budget';
  return photo ? 'photos' : 'messages';
}

/** Percakapan Asisten: membaca kalimat sederhana di perangkat, sisanya bertanya ke AI. */
export function useAssistant(money: MoneyDrafts | undefined, status: AssistantStatus | undefined) {
  const { i18n } = useTranslation();
  const { assistant, engine, session } = useData();
  const online = useOnline();
  const isAdmin = useIsAppAdmin();
  const queryClient = useQueryClient();
  const userId = session?.userId;
  const { owner, entries, thinking, start, add, patchDraft, dropFailed, setThinking } = useThread();

  useEffect(() => {
    if (userId) start(userId);
  }, [start, userId]);

  const send = useCallback(
    async (text: string, photo: string | null) => {
      if (!money || !userId || useThread.getState().thinking) return;
      const before = useThread.getState().entries;
      const answering = before.at(-1)?.kind === 'ask';
      const corrected = correctedDraft(before, text);
      const pocketIds = money.pockets.map((p) => p.id);
      const say = (key: SayKey, again = false) =>
        add({ kind: 'say', key, retry: again ? { text, photo } : null });
      add({ kind: 'me', text, photo });

      if (photo === null && !answering && !corrected) {
        const draft = readSentence(text, money);
        if (draft) {
          add({ kind: 'draft', draft, photo: null, byAi: false, state: 'open', undo: null });
          return;
        }
        if (!hasAmount(text)) {
          say('noAmount');
          return;
        }
      }
      // Foto yang sama tidak dibaca dua kali: hasilnya sudah ada di percakapan ini.
      const same =
        photo === null ? -1 : before.findLastIndex((e) => e.kind === 'me' && e.photo === photo);
      const asked = before[same];
      const answered = before[same + 1];
      if (asked?.kind === 'me' && asked.text === text && answered?.kind === 'draft') {
        if (answered.state === 'saved') say('photoSaved');
        else {
          patchDraft(answered.id, { state: 'dropped' });
          add({ ...answered, state: 'open', undo: null });
        }
        return;
      }
      if (!online) {
        say('offline', true);
        return;
      }
      if (status && !canAsk(status, photo !== null)) {
        say(restKey(status, photo !== null));
        return;
      }

      const request: AssistantRequest = {
        text,
        photo,
        history: historyFor(before, text, pocketIds),
        pockets: money.pockets.map((p) => p.name.trim().slice(0, 60) || '-').slice(0, 60),
        today: money.today,
        locale: i18n.language === 'en' ? 'en' : 'id',
      };
      setThinking(true);
      let answer: AssistantAnswer;
      try {
        answer = await assistant.ask(request);
        if (answer.kind === 'no_consent') {
          // Baru dinyalakan: persetujuannya mungkin masih dalam perjalanan ke server.
          await engine.syncNow();
          answer = await assistant.ask(request);
        }
      } finally {
        setThinking(false);
        void queryClient.invalidateQueries({ queryKey: statusKey(userId) });
      }
      // Keluar atau berganti akun selagi menunggu: jawabannya bukan milik percakapan yang baru.
      if (useThread.getState().owner !== userId) return;
      if (answer.kind === 'reply') {
        const last = before.at(-1);
        const shown = photo ?? (last?.kind === 'ask' ? last.photo : (corrected?.photo ?? null));
        if (corrected) patchDraft(corrected.id, { state: 'dropped' });
        addReply(answer.reply, shown);
      } else if (answer.kind === 'rest') say(answer.reason);
      else if (answer.kind === 'bad_key' || answer.kind === 'no_balance') {
        // Pengguna lain tidak bisa berbuat apa-apa dengan alasan ini.
        say(isAdmin ? answer.kind : 'not_ready');
      } else say(answer.kind, answer.kind === 'offline' || answer.kind === 'error');

      function addReply(reply: AssistantReply, seen: string | null) {
        if (reply.type === 'none') say(reply.reason);
        else if (reply.type === 'ask') add({ kind: 'ask', reply, photo: seen });
        else {
          const { kind, amount, note, day, salary, pocket } = reply;
          const pocketId = pocket === null ? null : (pocketIds[pocket] ?? null);
          add({
            kind: 'draft',
            draft: { kind, amount, note, day, salary, pocketId },
            photo: seen,
            byAi: true,
            state: 'open',
            undo: null,
          });
        }
      }
    },
    [
      add,
      assistant,
      engine,
      i18n.language,
      isAdmin,
      money,
      online,
      patchDraft,
      queryClient,
      setThinking,
      status,
      userId,
    ],
  );

  return {
    entries: owner === userId ? entries : [],
    thinking,
    send,
    /** Kirim ulang pesan yang gagal, tanpa menggandakannya di percakapan. */
    retry: async (text: string, photo: string | null) => {
      dropFailed();
      await send(text, photo);
    },
    patchDraft,
    canPhoto: status === undefined || (canAsk(status, true) && photosLeft(status) > 0),
  };
}
