import type { ReactNode } from 'react';
import type { CabinDoor } from '@/shared/pictures/CabinScene';
import { SplitLayout } from '@/shared/SplitLayout';
import { useDocumentTitle } from '@/shared/use-document-title';

/** Kerangka halaman auth tanpa navigasi aplikasi, dengan rumah kayu di atas atau di sampingnya. */
export function AuthLayout({
  title,
  description,
  children,
  footer,
  door,
  short,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  door?: CabinDoor;
  short?: boolean;
}) {
  useDocumentTitle(title);
  return (
    <SplitLayout {...(door ? { door } : {})} {...(short ? { short } : {})}>
      <h1 className="text-[1.75rem] leading-tight font-semibold tracking-tight">{title}</h1>
      {description ? <p className="mt-1.5 text-sm text-muted-foreground">{description}</p> : null}
      <div className="mt-6">{children}</div>
      {footer ? <div className="mt-6 text-sm text-muted-foreground">{footer}</div> : null}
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
