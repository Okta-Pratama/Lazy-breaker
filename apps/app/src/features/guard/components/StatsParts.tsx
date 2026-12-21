import { Card, CardContent, CardHeader, CardTitle } from '@lazy-breaker/ui';

export function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

export function RankCard({
  title,
  items,
  max,
  empty,
}: {
  title: string;
  items: { key: string; label: string; value: number; detail: string }[];
  max: number;
  empty: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{empty}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {items.map((item) => (
              <li key={item.key} className="flex flex-col gap-1 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="truncate">{item.label}</span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">{item.detail}</span>
                </div>
                <span aria-hidden="true" className="h-2 rounded-full bg-secondary">
                  <span
                    className="block h-2 rounded-full bg-primary"
                    style={{ width: `${String((item.value / max) * 100)}%` }}
                  />
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
