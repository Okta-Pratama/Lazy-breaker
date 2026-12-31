import { messagesLeft, photosLeft, type AssistantStatus } from '@lazy-breaker/core';
import { Section } from '@lazy-breaker/ui';
import { Wallet, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Abilities } from '../lib/use-assistant';
import { MoreQuotaLink } from './MoreQuota';
import { PLAN_ICONS } from '../lib/plan-icons';

const MONEY_ABLE = ['receipt', 'out', 'in'] as const;
const PLANS_ABLE: readonly [string, LucideIcon][] = [
  ...Object.entries(PLAN_ICONS),
  ['money', Wallet],
];

/** Sisa jatah hari ini. */
export function QuotaRows({ status, example }: { status: AssistantStatus; example: string }) {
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
        {t('assistant.quota.note', { example })}
      </p>
    </>
  );
}

/** Kolom kanan di PC: sisa jatah dan apa saja yang bisa dicatat. */
export function QuotaPanel({
  status,
  can,
  example,
}: {
  status: AssistantStatus | undefined;
  can: Abilities;
  example: string;
}) {
  const { t } = useTranslation();
  const plans = PLANS_ABLE.filter(([key]) => can.money || key !== 'money');
  return (
    <aside className="hidden flex-col gap-9 lg:flex">
      {status ? (
        <Section id="assistant-quota" title={t('assistant.quota.title')}>
          <QuotaRows status={status} example={example} />
          <MoreQuotaLink />
        </Section>
      ) : null}
      <Section id="assistant-able" title={t('assistant.able.title')}>
        <ul className="divide-y border-y">
          {can.plans
            ? plans.map(([key, Icon]) => (
                <li key={key} className="flex items-center gap-3 py-3">
                  <Icon
                    aria-hidden="true"
                    className="size-5 shrink-0 text-sky"
                    strokeWidth={1.75}
                  />
                  {t(`assistant.able.${key}`)}
                </li>
              ))
            : MONEY_ABLE.map((key) => (
                <li key={key} className="py-3">
                  {t(`assistant.able.${key}`)}
                </li>
              ))}
        </ul>
        <p className="mt-2.5 text-sm text-muted-foreground">
          {t(can.plans ? 'assistant.able.noDelete' : 'assistant.able.disclaimer')}
        </p>
      </Section>
    </aside>
  );
}
