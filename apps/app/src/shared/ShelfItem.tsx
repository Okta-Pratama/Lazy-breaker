import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { BackState } from './use-back-to';

/** Satu benda di rak: seluruh bidangnya tautan, menunya di atas tautan itu. */
export function ShelfItem({
  to,
  state,
  face,
  note,
  menu,
}: {
  to: string;
  state?: BackState;
  face: ReactNode;
  note: ReactNode;
  menu?: ReactNode;
}) {
  return (
    <div className="group relative flex h-full min-w-0 flex-col">
      <Link
        to={to}
        state={state}
        className="flex min-w-0 grow flex-col rounded-md outline-none after:absolute after:inset-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
      >
        <span className="flex grow flex-col transition-transform duration-200 ease-out group-hover:-translate-y-1 motion-reduce:transform-none">
          {face}
        </span>
        <span className="mt-1 flex min-h-11 items-center gap-1.5 pr-9 text-xs text-muted-foreground">
          {note}
        </span>
      </Link>
      {menu ? <div className="absolute -right-3 bottom-0 z-1">{menu}</div> : null}
    </div>
  );
}
