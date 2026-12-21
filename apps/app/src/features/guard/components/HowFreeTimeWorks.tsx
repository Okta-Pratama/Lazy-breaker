import { Card, CardContent, CardHeader, CardTitle } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useStringList } from '@/shared/use-string-list';

/**
 * Penjelasan Waktu Santai untuk pengguna yang belum punya data hari ini (About #154): lebih
 * berguna daripada cincin "0 dari 0" yang belum bermakna apa-apa.
 */
export function HowFreeTimeWorks() {
  const { t } = useTranslation();
  const steps = useStringList('guard.how.steps');
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('guard.how.title')}</CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col gap-3">
          {steps.map((step, index) => (
            <li key={step} className="flex items-start gap-3 text-sm">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                {index + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
