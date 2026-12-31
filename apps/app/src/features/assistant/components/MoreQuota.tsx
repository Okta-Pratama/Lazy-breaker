import { Button, cn } from '@lazy-breaker/ui';
import { ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/use-platform';

const CONTACT_URL = 'https://oktapratama.my.id/#footer';

/**
 * Donasinya terjadi di luar aplikasi. Di Android tidak ditampilkan: Google Play tidak mengizinkan
 * fitur digital ditukar dengan pembayaran di luar tokonya (About #286).
 */
const useCanDonate = () => usePlatform().kind !== 'android';

/** Ajakan menghubungi pemilik aplikasi untuk menambah jatah. */
export function MoreQuota({ className }: { className?: string }) {
  const { t } = useTranslation();
  if (!useCanDonate()) return null;
  return (
    <section
      aria-labelledby="assistant-more"
      className={cn('max-w-xl border-t pt-5 max-sm:text-pretty', className)}
    >
      <h3 id="assistant-more" className="font-medium">
        {t('assistant.more.title')}
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">{t('assistant.more.body')}</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <Button asChild size="lg">
          <a href={CONTACT_URL} target="_blank" rel="noopener noreferrer">
            {t('assistant.more.action')}
            <ArrowUpRight aria-hidden="true" strokeWidth={1.75} />
          </a>
        </Button>
        <p className="text-sm text-muted-foreground max-sm:text-center">
          {t('assistant.more.opens')}
        </p>
      </div>
    </section>
  );
}

/** Versi satu baris untuk kolom kanan di PC. */
export function MoreQuotaLink() {
  const { t } = useTranslation();
  if (!useCanDonate()) return null;
  return (
    <a
      href={CONTACT_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-2 inline-flex min-h-8 items-center gap-1.5 rounded-md text-sm font-medium text-sky outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
    >
      {t('assistant.more.link')}
      <ArrowUpRight aria-hidden="true" className="size-4" strokeWidth={1.75} />
    </a>
  );
}
