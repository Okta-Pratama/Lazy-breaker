import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { SplitLayout } from '@/shared/SplitLayout';

/** Kerangka halaman auth tanpa navigasi aplikasi; di PC terbagi dengan panel merek. */
export function AuthLayout({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <SplitLayout className="justify-center max-lg:min-h-dvh">
      <div className="mb-8 flex items-center gap-2.5 lg:hidden">
        <img src="/favicon.svg" alt="" className="size-8" />
        <span className="font-bold tracking-tight">{t('app.name')}</span>
      </div>
      <h1 className="text-[28px] font-bold leading-tight tracking-tight">{title}</h1>
      {description ? (
        <p className="mt-1.5 text-[15px] text-muted-foreground">{description}</p>
      ) : null}
      <div className="mt-8">{children}</div>
      {footer ? <div className="mt-8 text-sm text-muted-foreground">{footer}</div> : null}
    </SplitLayout>
  );
}

export function FormAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
    >
      {message}
    </p>
  );
}
