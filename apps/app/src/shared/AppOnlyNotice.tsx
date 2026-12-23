import { Button } from '@lazy-breaker/ui';
import { Download, Smartphone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { downloadLinks } from './downloads';

/**
 * Halaman yang sebagian fungsinya hanya jalan di aplikasi, dibuka di web/komputer (About #160).
 * Menyebut apa yang bisa dilakukan di sini DAN apa yang tidak, supaya tidak terasa rusak.
 */
export function AppOnlyNotice({ title, description }: { title: string; description: string }) {
  const { t } = useTranslation();
  const android = downloadLinks().android;
  return (
    <aside
      aria-label={title}
      className="flex flex-wrap items-start gap-x-4 gap-y-3 rounded-xl border bg-card p-4"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
        <Smartphone aria-hidden="true" className="size-5" />
      </span>
      <div className="min-w-0 flex-1 basis-56">
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
      </div>
      {android ? (
        <Button asChild variant="outline" size="sm">
          <a href={android}>
            <Download aria-hidden="true" />
            {t('appOnly.download')}
          </a>
        </Button>
      ) : (
        <span className="rounded-md bg-secondary px-2 py-1 text-xs text-secondary-foreground">
          {t('appOnly.soon')}
        </span>
      )}
    </aside>
  );
}
