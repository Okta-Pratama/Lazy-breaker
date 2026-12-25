import { TEMPLATE_LABEL_KEYS, type TemplateId, type TemplateLabels } from '@lazy-breaker/core';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

/** Teks template dalam bahasa aplikasi; core hanya mengatur letaknya. */
export function useTemplateLabels() {
  const { t } = useTranslation();
  return useCallback(
    <T extends TemplateId>(id: T): TemplateLabels<T> =>
      Object.fromEntries(
        TEMPLATE_LABEL_KEYS[id].map((key: string) => {
          const i18nKey: string = `workspace.templates.${id}.labels.${key}`;
          return [key, t(i18nKey)];
        }),
      ) as TemplateLabels<T>,
    [t],
  );
}
