import { Button, Card, CardContent, CardHeader, CardTitle } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { appVersion } from '@/app/data/device';
import { usePlatform } from '@/app/use-platform';
import { Page } from '@/shared/Page';

const ISSUES_URL = 'https://github.com/Okta-Pratama/Lazy-breaker/issues/new';
const FAQ = ['start', 'offline', 'prayer', 'reminder', 'relax', 'team', 'privacy'] as const;

/** Bantuan: pertanyaan umum, lapor masalah, dan versi aplikasi. */
export function Component() {
  const { t } = useTranslation();
  const { kind } = usePlatform();
  const version = appVersion();
  // Hanya versi & jenis perangkat yang diisikan; tidak ada data akun di alamat tautan.
  const body = t('help.reportBody', { version, platform: kind });
  const email = import.meta.env.VITE_SUPPORT_EMAIL;
  const subject = encodeURIComponent(t('help.reportSubject'));

  return (
    <Page title={t('help.title')} description={t('help.description')} backTo="/settings">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-labelledby="faq-title">
          <h2 id="faq-title" className="mb-3 text-[17px] font-semibold tracking-tight">
            {t('help.faqTitle')}
          </h2>
          <div className="divide-y rounded-lg border bg-card">
            {FAQ.map((key) => (
              <details key={key} className="px-5">
                <summary className="flex min-h-14 cursor-pointer items-center py-3 text-[14.5px] font-medium">
                  {t(`help.faq.${key}.q`)}
                </summary>
                <p className="pb-4 text-sm text-muted-foreground">{t(`help.faq.${key}.a`)}</p>
              </details>
            ))}
          </div>
        </section>
        <Card>
          <CardHeader>
            <CardTitle>{t('help.reportTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">{t('help.reportDescription')}</p>
            {email ? (
              <Button asChild>
                <a href={`mailto:${email}?subject=${subject}&body=${encodeURIComponent(body)}`}>
                  {t('help.sendEmail')}
                </a>
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <a
                href={`${ISSUES_URL}?title=${subject}&body=${encodeURIComponent(body)}`}
                target="_blank"
                rel="noreferrer"
              >
                {t('help.openIssue')}
              </a>
            </Button>
            <p className="text-sm text-muted-foreground tabular-nums">
              {t('help.version', { version })}
            </p>
          </CardContent>
        </Card>
      </div>
    </Page>
  );
}
