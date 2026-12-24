import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lazy-breaker/ui';
import { Check, ShieldCheck, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Toggle } from './Toggle';

const SENT = ['productive', 'targets', 'quota', 'checkins'] as const;

/** Layar persetujuan (04 §7): jelaskan persis apa yang dikirim sebelum Coach menyala. */
export function OptInCard({
  onEnable,
}: {
  onEnable: (choice: { shareAppNames: boolean; includeFinance: boolean }) => void;
}) {
  const { t } = useTranslation();
  const [shareAppNames, setShareAppNames] = useState(false);
  const [includeFinance, setIncludeFinance] = useState(false);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles aria-hidden="true" className="size-5 text-primary" strokeWidth={1.75} />
          {t('coach.optIn.title')}
        </CardTitle>
        <CardDescription>{t('coach.optIn.body')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <section>
          <h2 className="mb-2 text-base font-semibold">{t('coach.optIn.sentTitle')}</h2>
          <ul className="flex flex-col gap-1.5 text-sm">
            {SENT.map((key) => (
              <li key={key} className="flex gap-2">
                <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                {t(`coach.optIn.sent.${key}`)}
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-lg bg-secondary p-3 text-sm">
          <h2 className="mb-1 flex items-center gap-2 font-semibold">
            <ShieldCheck aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {t('coach.optIn.neverTitle')}
          </h2>
          <p className="text-muted-foreground">{t('coach.optIn.never')}</p>
        </section>
        <div className="flex flex-col">
          <Toggle
            checked={shareAppNames}
            onChange={setShareAppNames}
            label={t('coach.optIn.shareAppNames')}
          />
          <Toggle
            checked={includeFinance}
            onChange={setIncludeFinance}
            label={t('coach.optIn.includeFinance')}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Button
            className="self-start"
            onClick={() => onEnable({ shareAppNames, includeFinance })}
          >
            {t('coach.optIn.enable')}
          </Button>
          <p className="text-xs text-muted-foreground">{t('coach.optIn.note')}</p>
        </div>
      </CardContent>
    </Card>
  );
}
