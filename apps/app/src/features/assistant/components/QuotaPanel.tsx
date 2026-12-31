import { messagesLeft, photosLeft, type AssistantStatus } from '@lazy-breaker/core';
import { Section } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';

const ABLE = ['receipt', 'out', 'in'] as const;

/** Sisa jatah hari ini. */
export function QuotaRows({ status }: { status: AssistantStatus }) {
  const { t } = useTranslation();
  const rows = [
    ['photos', photosLeft(status), status.photosPerDay],
    ['messages', messagesLeft(status), status.messagesPerDay],
  ] as const;
  return (
    <>
      <ul className="divide-y border-y">
        {rows.map(([key, left, total]) => (
          <li key={key} className="flex justify-between gap-4 py-3">
            <span>{t(`assistant.quota.${key}`)}</span>
            <span className="text-muted-foreground tabular-nums">
              <span className="font-semibold text-foreground">{left}</span>{' '}
              {t('assistant.quota.of', { total })}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2.5 text-sm text-pretty text-muted-foreground">
        {t('assistant.quota.note')}
      </p>
    </>
  );
}

/** Kolom kanan di PC: sisa jatah dan apa saja yang bisa dicatat. */
export function QuotaPanel({ status }: { status: AssistantStatus | undefined }) {
  const { t } = useTranslation();
  return (
    <aside className="hidden flex-col gap-9 lg:flex">
      {status ? (
        <Section id="assistant-quota" title={t('assistant.quota.title')}>
          <QuotaRows status={status} />
        </Section>
      ) : null}
      <Section id="assistant-able" title={t('assistant.able.title')}>
        <ul className="divide-y border-y">
          {ABLE.map((key) => (
            <li key={key} className="py-3">
              {t(`assistant.able.${key}`)}
            </li>
          ))}
        </ul>
        <p className="mt-2.5 text-sm text-muted-foreground">{t('assistant.able.disclaimer')}</p>
      </Section>
    </aside>
  );
}
