import { assistantSettingsSchema, type AssistantSettings } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';

/** `user_settings.assistant`. `undefined` = memuat. */
export function useAssistantSettings(): AssistantSettings | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  const row = useLiveRows(
    async () => (userId ? ((await db.rows('user_settings').get(userId)) ?? null) : null),
    [db, userId],
  );
  return useMemo(
    () => (row === undefined ? undefined : assistantSettingsSchema.parse(row?.assistant ?? {})),
    [row],
  );
}

/** Menyalakan atau mematikan Asisten; langsung dikirim karena server memeriksanya sendiri. */
export function useSaveAssistant(): (settings: AssistantSettings) => Promise<void> {
  const { engine, session } = useData();
  const repo = useRepository('user_settings');
  const userId = session?.userId;
  return useCallback(
    async (assistant) => {
      if (!repo || !userId) return;
      await repo.update(userId, { assistant });
      void engine.syncNow();
    },
    [engine, repo, userId],
  );
}

/** Yang menyalakan ikut menyetujui kemampuan yang sudah dibuka untuknya (13 §1). */
export const enabledSettings = (plansOpen: boolean): AssistantSettings => ({
  enabled: true,
  plans: plansOpen ? true : null,
  google: true,
});

/** Dimatikan berarti persetujuannya ditarik; saat dinyalakan lagi ditanya dari awal. */
export const DISABLED: AssistantSettings = { enabled: false, plans: null, google: false };

/** Menyala atau belum, untuk Pengaturan › Asisten. */
export function useAssistantNote(): string | undefined {
  const { t } = useTranslation();
  const settings = useAssistantSettings();
  return settings && t(settings.enabled ? 'assistant.settings.on' : 'settings.notes.off');
}
