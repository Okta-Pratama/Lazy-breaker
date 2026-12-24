import type { ReactNode } from 'react';

/** Satu kalimat di Hari Ini yang perlu diketahui atau dijawab, tombolnya di kanan bila muat. */
export function Note({
  text,
  children,
  role,
}: {
  text: ReactNode;
  children?: ReactNode;
  role?: 'note' | 'status';
}) {
  return (
    <div
      role={role}
      className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-card px-6 py-4 text-[15px]"
    >
      <p className="max-w-[70ch] min-w-0 flex-[1_1_14rem]">{text}</p>
      {children ? <div className="flex flex-wrap gap-4 empty:hidden">{children}</div> : null}
    </div>
  );
}
