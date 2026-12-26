import type { ReactNode } from 'react';
import { Logo } from '@/shared/Logo';
import { SplitLayout } from '@/shared/SplitLayout';
import { useDocumentTitle } from '@/shared/use-document-title';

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
  useDocumentTitle(title);
  return (
    <SplitLayout className="justify-center max-lg:min-h-dvh">
      <Logo className="mb-8 h-8 self-start lg:hidden" />
      <h1 className="text-2xl font-semibold leading-tight tracking-tight">{title}</h1>
      {description ? <p className="mt-1.5 text-sm text-muted-foreground">{description}</p> : null}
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
