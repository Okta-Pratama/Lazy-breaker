import { Card, CardContent } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';

/** Kartu bagian layar Statistik dengan judul sebagai label region. */
export function StatsSection({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const id = `stats-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <Card>
      <CardContent className="p-4">
        <section aria-labelledby={id}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 id={id} className="text-[17px] font-semibold tracking-tight">
              {title}
            </h2>
            {action}
          </div>
          {children}
        </section>
      </CardContent>
    </Card>
  );
}
