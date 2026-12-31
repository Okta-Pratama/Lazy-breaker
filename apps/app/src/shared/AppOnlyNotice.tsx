import { useTranslation } from 'react-i18next';
import { downloadLinks } from './downloads';

/**
 * Halaman yang sebagian fungsinya hanya jalan di aplikasi, dibuka di web/komputer (About #160).
 * Menyebut apa yang bisa dilakukan di sini DAN apa yang tidak, supaya tidak terasa rusak.
 */
export function AppOnlyNotice({ title, description }: { title: string; description?: string }) {
  const { t } = useTranslation();
  const android = downloadLinks().android;
  return (
    <aside aria-label={title} className="mt-1 max-w-[70ch] text-sm text-muted-foreground">
      <p>
        {title}. {description ? `${description} ` : null}
        {android ? (
          <a
            href={android}
            className="inline-block py-1 font-medium text-foreground underline underline-offset-4"
          >
            {t('appOnly.download')}
          </a>
        ) : (
          <span>{t('appOnly.soon')}</span>
        )}
        .
      </p>
    </aside>
  );
}
