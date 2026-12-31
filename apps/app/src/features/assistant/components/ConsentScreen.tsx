import { Button, Section } from '@lazy-breaker/ui';
import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

const NOT_SENT = ['content', 'team'] as const;

/** Persis apa yang dikirim dan ke mana. Dipakai layar persetujuan dan Pengaturan › Asisten. */
export function WhatIsSent({
  plans,
  google = true,
  isNew = false,
}: {
  /** Nama kolom papannya ikut dikirim. */
  plans: boolean;
  /** Sudah setuju dikirim ke Google; yang setuju sebelum itu tetap hanya ke DeepSeek. */
  google?: boolean;
  /** Tandai yang bertambah sejak persetujuan sebelumnya. */
  isNew?: boolean;
}) {
  const { t } = useTranslation();
  const sent = plans
    ? (['content', 'pockets', 'columns'] as const)
    : (['content', 'pockets'] as const);
  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-2 lg:gap-x-14">
        <Section id="assistant-sent" title={t('assistant.consent.sentTitle')}>
          <ul className="divide-y border-t">
            {sent.map((key) => (
              <li key={key} className="flex gap-3 py-3 text-[0.9375rem]">
                <Check
                  aria-hidden="true"
                  className="mt-0.5 size-[18px] shrink-0 text-sky"
                  strokeWidth={1.75}
                />
                <span>
                  {t(`assistant.consent.sent.${key}`)}
                  {isNew && key === 'columns' ? (
                    <span className="font-medium text-sky">{` ${t('assistant.consent.new')}`}</span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </Section>
        <Section id="assistant-not-sent" title={t('assistant.consent.notSentTitle')}>
          <ul className="divide-y border-y">
            {NOT_SENT.map((key) => (
              <li key={key} className="py-3 text-[0.9375rem]">
                {t(`assistant.consent.notSent.${key}`)}
              </li>
            ))}
          </ul>
        </Section>
      </div>
      <p className="mt-5 max-w-[70ch] text-sm text-pretty text-muted-foreground">
        {t(google ? 'assistant.consent.where' : 'assistant.consent.whereDeepSeek')}
      </p>
    </div>
  );
}

/** Asisten mati sejak awal; layar ini muncul sebelum apa pun dikirim. */
export function ConsentScreen({
  body,
  plans,
  isNew = false,
  action,
  onEnable,
  decline,
}: {
  body: string;
  plans: boolean;
  isNew?: boolean;
  action: string;
  onEnable: () => void;
  decline?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-8">
      <p className="max-w-[60ch]">{body}</p>
      <WhatIsSent plans={plans} isNew={isNew} />
      <div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button size="lg" onClick={onEnable}>
            {action}
          </Button>
          {decline}
        </div>
        <p className="mt-3 text-sm text-muted-foreground max-sm:text-center">
          {t('assistant.consent.note')}
        </p>
      </div>
    </div>
  );
}
