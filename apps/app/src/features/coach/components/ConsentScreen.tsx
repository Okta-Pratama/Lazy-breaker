import type { CoachSettings } from '@lazy-breaker/core';
import { Button, ListRow, Section, Switch } from '@lazy-breaker/ui';
import { Check } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const SENT = ['focus', 'targets', 'leisure', 'schedule'] as const;
const OPTIONAL = ['shareAppNames', 'includeFinance'] as const;

type Choice = Pick<CoachSettings, (typeof OPTIONAL)[number]>;

/** Layar persetujuan (04 §7): jelaskan persis apa yang dikirim sebelum saran mingguan menyala. */
export function ConsentScreen({ onEnable }: { onEnable: (choice: Choice) => void }) {
  const { t } = useTranslation();
  const [choice, setChoice] = useState<Choice>({ shareAppNames: false, includeFinance: false });
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-2 lg:gap-x-14">
      <div className="flex min-w-0 flex-col gap-10">
        <p className="max-w-[60ch]">{t('coach.optIn.body')}</p>
        <Section id="coach-sent" title={t('coach.optIn.sentTitle')}>
          <ul className="divide-y border-t">
            {SENT.map((key) => (
              <li key={key} className="flex gap-3 py-3 text-sm">
                <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
                {t(`coach.optIn.sent.${key}`)}
              </li>
            ))}
          </ul>
        </Section>
      </div>
      <div className="flex min-w-0 flex-col gap-10">
        <Section id="coach-optional" title={t('coach.optIn.optionalTitle')}>
          <ul className="divide-y border-t">
            {OPTIONAL.map((key) => (
              <ListRow
                key={key}
                title={t(`coach.settings.${key}`)}
                note={t(`coach.settings.${key}Note`)}
                control={
                  <Switch
                    aria-label={t(`coach.settings.${key}`)}
                    checked={choice[key]}
                    onCheckedChange={(on) => setChoice((c) => ({ ...c, [key]: on }))}
                  />
                }
              />
            ))}
          </ul>
        </Section>
        <Section id="coach-never" title={t('coach.optIn.neverTitle')}>
          <p className="border-t pt-3 text-sm text-muted-foreground">{t('coach.optIn.never')}</p>
        </Section>
        <div>
          <Button size="lg" className="w-full sm:w-auto" onClick={() => onEnable(choice)}>
            {t('coach.optIn.enable')}
          </Button>
          <p className="mt-2 text-sm text-muted-foreground">{t('coach.optIn.note')}</p>
        </div>
      </div>
    </div>
  );
}
