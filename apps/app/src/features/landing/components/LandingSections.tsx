import { Button } from '@lazy-breaker/ui';
import { Download, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function SectionHeading({ title, body }: { title: string; body: string }) {
  return (
    <div data-reveal className="max-w-2xl">
      <h2 className="text-3xl font-bold tracking-tight text-balance">{title}</h2>
      <p className="mt-3 text-lg leading-relaxed text-muted-foreground">{body}</p>
    </div>
  );
}

export function DownloadCard({
  icon: Icon,
  title,
  body,
  href,
  action,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  href: string | null;
  action: string;
}) {
  const { t } = useTranslation();
  return (
    <li data-reveal className="flex flex-col rounded-xl border bg-card p-5">
      <Icon aria-hidden="true" className="size-7 text-primary" strokeWidth={1.75} />
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
      {href ? (
        <Button asChild variant="outline" className="mt-5">
          <a href={href} rel="noopener" download>
            <Download aria-hidden="true" strokeWidth={2} />
            {action}
          </a>
        </Button>
      ) : (
        <Button variant="outline" className="mt-5" disabled>
          {t('landing.download.soon')}
        </Button>
      )}
    </li>
  );
}
