import {
  canAsk,
  hasAmount,
  readPlan,
  readSentence,
  type AssistantReply,
  type AssistantRequest,
  type AssistantStatus,
  type MoneyReply,
  type PlanItem,
} from '@lazy-breaker/core';
import type { AssistantAnswer } from '@lazy-breaker/db';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import type { MoneyDrafts } from '@/features/finance';
import { useIsAppAdmin } from '@/app/data/use-app-admin';
import { useOnline } from '@/shared/use-online';
import { finishRow } from './plan-text';
import { correctedDraft, historyFor, useThread, type SayKey, type SayPage } from './thread';
import type { PlanStore } from './use-plans';

const statusKey = (userId: string | undefined) => ['assistant-status', userId];

/** Sisa jatah hari ini; `undefined` saat memuat atau tanpa internet. */
export function useAssistantStatus(): AssistantStatus | undefined {
  return useStatusQuery().data;
}

/** Sama seperti di atas, untuk layar yang perlu tahu apakah jawabannya masih ditunggu. */
export function useStatusQuery() {
  const { assistant, session } = useData();
  const online = useOnline();
  return useQuery({
    queryKey: statusKey(session?.userId),
    queryFn: () => assistant.status(),
    enabled: online && Boolean(session?.userId),
    retry: false,
  });
}

/** Alasan pesan ini tidak bisa dikirim ke AI. */
function restKey(status: AssistantStatus, photo: boolean): SayKey {
  if (!status.enabled) return 'off';
  if (status.budgetReached) return 'budget';
  return photo ? 'photos' : 'messages';
}

export interface Abilities {
  /** Mencatat uang: dibuka admin dan Keuangannya sudah disiapkan. */
  money: boolean;
  /** Mencatat tugas, jadwal, dan alarm: disetujui pengguna dan dibuka admin. */
  plans: boolean;
}

/** Percakapan Asisten: membaca kalimat sederhana di perangkat, sisanya bertanya ke AI. */
export function useAssistant(
  can: Abilities,
  money: MoneyDrafts | undefined,
  plans: PlanStore | undefined,
  status: AssistantStatus | undefined,
) {
  const { i18n, t } = useTranslation();
  const { assistant, engine, session } = useData();
  const online = useOnline();
  const isAdmin = useIsAppAdmin();
  const queryClient = useQueryClient();
  const userId = session?.userId;
  const { owner, entries, thinking, start, add, patchDraft, patchPlans, dropFailed, setThinking } =
    useThread();

  useEffect(() => {
    if (userId) start(userId);
  }, [start, userId]);

  const send = useCallback(
    async (text: string, photo: string | null, label = text) => {
      if (!money || !plans || !userId || useThread.getState().thinking) return;
      const before = useThread.getState().entries;
      const answering = before.at(-1)?.kind === 'ask';
      const corrected = correctedDraft(before, text);
      const pocketIds = money.pockets.map((p) => p.id);
      const columnIds = plans.columns.map((c) => c.id);
      const say = (key: SayKey, extra: { again?: boolean; page?: SayPage | null } = {}) =>
        add({
          kind: 'say',
          key,
          retry: extra.again ? { text, photo } : null,
          page: extra.page ?? null,
        });
      const now = plans.now();
      const addPlans = (items: readonly PlanItem[]) => {
        const rows = items.map(({ column, ...item }, key) => ({
          ...finishRow(item),
          key,
          columnId: column === null ? null : (columnIds[column] ?? null),
        }));
        add({ kind: 'plans', rows, state: 'open', undo: null });
      };
      add({ kind: 'me', text: label, photo });

      if (photo === null && !corrected) {
        const reading = can.plans ? readPlan(text, now) : null;
        if (reading?.kind === 'plan') {
          addPlans([{ ...reading.draft, column: null }]);
          return;
        }
        if (reading?.kind === 'refuse') {
          say(reading.what === 'delete' ? 'cannotDelete' : 'cannotChange', { page: reading.page });
          return;
        }
        if (reading?.kind === 'ask') {
          add({
            kind: 'ask',
            question: t('assistant.ask.hour', { hour: reading.hour }),
            note: '',
            day: null,
            photo: null,
            options: reading.options.map((o) => ({
              label: o.clock.replace(':', i18n.language === 'en' ? ':' : '.'),
              text: o.text,
            })),
          });
          return;
        }
        if (!answering) {
          const draft = readSentence(text, money);
          if (draft && can.money) {
            add({ kind: 'draft', draft, photo: null, byAi: false, state: 'open', undo: null });
            return;
          }
          if (draft && status?.money !== false) {
            say('setupFinance', { page: 'finance' });
            return;
          }
          if (!can.plans && !hasAmount(text)) {
            say('noAmount');
            return;
          }
        }
      }
      if (photo !== null && !can.money) {
        say(money.ready ? 'off' : 'setupFinance', { page: money.ready ? null : 'finance' });
        return;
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
        say('offline', { again: true });
        return;
      }
      if (status && !canAsk(status, photo !== null)) {
        say(restKey(status, photo !== null));
        return;
      }

      const named = (names: readonly string[], max: number) =>
        names.map((name) => name.trim().slice(0, 60) || '-').slice(0, max);
      const request: AssistantRequest = {
        text,
        photo,
        history: historyFor(before, text, { pocketIds, columnIds, plans: can.plans && !photo }),
        pockets: can.money
          ? named(
              money.pockets.map((p) => p.name),
              60,
            )
          : [],
        today: can.plans ? now.today : money.today,
        locale: i18n.language === 'en' ? 'en' : 'id',
        money: can.money,
        plans: can.plans,
        // Tanpa persetujuannya, nama kolom papannya tidak pernah keluar dari perangkat ini.
        columns: can.plans
          ? named(
              plans.columns.map((c) => c.title),
              20,
            )
          : [],
        clock: now.clock,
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
        const oldPhoto = corrected?.kind === 'draft' ? corrected.photo : null;
        const shown = photo ?? (last?.kind === 'ask' ? last.photo : oldPhoto);
        // Yang lama baru diganti bila ada penggantinya; penolakan tidak menghilangkannya.
        if (corrected && answer.reply.type !== 'none') {
          if (corrected.kind === 'plans') patchPlans(corrected.id, { state: 'dropped' });
          else patchDraft(corrected.id, { state: 'dropped' });
        }
        addReply(answer.reply, shown);
      } else if (answer.kind === 'rest') say(answer.reason);
      else if (answer.kind === 'bad_key' || answer.kind === 'no_balance') {
        // Pengguna lain tidak bisa berbuat apa-apa dengan alasan ini.
        say(isAdmin ? answer.kind : 'not_ready');
      } else say(answer.kind, { again: answer.kind === 'offline' || answer.kind === 'error' });

      function addMoney(reply: MoneyReply, seen: string | null) {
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
      function addReply(reply: AssistantReply, seen: string | null) {
        switch (reply.type) {
          case 'none':
            say(reply.reason);
            return;
          case 'ask': {
            const { question, note, day, options } = reply;
            add({
              kind: 'ask',
              question,
              note,
              day,
              photo: seen,
              options: options.map((option) => ({ label: option, text: option })),
            });
            return;
          }
          case 'draft':
            addMoney(reply, seen);
            return;
          case 'drafts':
            for (const draft of reply.money) addMoney(draft, null);
            if (reply.plans.length > 0) addPlans(reply.plans);
        }
      }
    },
    [
      add,
      assistant,
      can.money,
      can.plans,
      engine,
      i18n.language,
      isAdmin,
      money,
      online,
      patchDraft,
      patchPlans,
      plans,
      queryClient,
      setThinking,
      status,
      t,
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
    patchPlans,
    canPhoto: can.money && (status === undefined || canAsk(status, true)),
  };
}
