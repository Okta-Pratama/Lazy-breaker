import { Button } from '@lazy-breaker/ui';
import { TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';

type Action = { to: string; onClick?: never } | { to?: never; onClick: () => void };

/** Izin yang hilang, di atas halaman: tanpa ini penjaganya diam-diam tidak bekerja. */
export function PermissionNotice({
  text,
  action,
  to,
  onClick,
}: { text: string; action: string } & Action) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border bg-card px-5 py-3 text-sm"
    >
      <TriangleAlert
        aria-hidden="true"
        className="size-5 shrink-0 text-destructive"
        strokeWidth={1.75}
      />
      <p className="min-w-0 flex-[1_1_14rem]">{text}</p>
      {to ? (
        <Button asChild variant="outline">
          <Link to={to}>{action}</Link>
        </Button>
      ) : (
        <Button variant="outline" onClick={onClick}>
          {action}
        </Button>
      )}
    </div>
  );
}
