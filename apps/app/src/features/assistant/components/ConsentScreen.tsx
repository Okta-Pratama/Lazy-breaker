import { Button, Section } from '@lazy-breaker/ui';
import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

const SENT = ['content', 'pockets'] as const;
const KNOW = ['storage', 'photo', 'never'] as const;

/** Persis apa yang dikirim dan ke mana. Dipakai layar persetujuan dan Pengaturan › Asisten. */
export function WhatIsSent() {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-2 lg:gap-x-14">
      <Section id="assistant-sent" title={t('assistant.consent.sentTitle')}>
        <ul className="divide-y border-t">
          {SENT.map((key) => (
            <li key={key} className="flex gap-3 py-3 text-[0.9375rem]">
              <Check
                aria-hidden="true"
                className="mt-0.5 size-[18px] shrink-0 text-sky"
                strokeWidth={1.75}
              />
              {t(`assistant.consent.sent.${key}`)}
            </li>
          ))}
        </ul>
      </Section>
      <Section id="assistant-know" title={t('assistant.consent.knowTitle')}>
        <ul className="divide-y border-t">
          {KNOW.map((key) => (
            <li key={key} className="py-3 text-[0.9375rem]">
              {t(`assistant.consent.know.${key}`)}
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

/** Asisten mati sejak awal; layar ini muncul sebelum apa pun dikirim. */
export function ConsentScreen({
  onEnable,
  decline,
}: {
  onEnable: () => void;
  decline?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-8">
      <p className="max-w-[60ch]">{t('assistant.consent.body')}</p>
      <WhatIsSent />
      <div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button size="lg" onClick={onEnable}>
            {t('assistant.consent.enable')}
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
