import { Section } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useStringList } from '@/shared/use-string-list';

/** Penjelasan Waktu Santai untuk yang belum punya data: lebih berguna daripada "0 dari 0". */
export function HowFreeTimeWorks() {
  const { t } = useTranslation();
  return (
    <Section id="leisure-how" title={t('guard.how.title')}>
      <ol className="flex list-decimal flex-col gap-4 pl-5 text-sm">
        {useStringList('guard.how.steps').map((step) => (
          <li key={step} className="pl-1">
            {step}
          </li>
        ))}
      </ol>
    </Section>
  );
}
