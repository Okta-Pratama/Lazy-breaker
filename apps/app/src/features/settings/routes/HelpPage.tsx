import { Button, Section } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { appVersion } from '@/app/data/device';
import { usePlatform } from '@/app/use-platform';
import { Page } from '@/shared/Page';
import { Question } from '../components/Question';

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
    <Page title={t('help.title')} backTo="/settings">
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-2 lg:gap-x-14">
        <Section id="help-faq" title={t('help.faqTitle')}>
          <ul className="divide-y border-t">
            {FAQ.map((key) => (
              <Question key={key} id={key} />
            ))}
          </ul>
        </Section>
        <Section id="help-report" title={t('help.reportTitle')}>
          <div className="flex flex-col items-start gap-4 border-t pt-4 text-sm">
            <p className="max-w-[70ch] text-muted-foreground">{t('help.reportDescription')}</p>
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
            <p className="text-muted-foreground tabular-nums">{t('help.version', { version })}</p>
          </div>
        </Section>
      </div>
    </Page>
  );
}
