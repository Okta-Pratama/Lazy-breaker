import type { NoticeKind } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import {
  CalendarDays,
  ChartColumn,
  ListTodo,
  MoonStar,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

const ICONS: Readonly<Record<NoticeKind, LucideIcon>> = {
  schedule: CalendarDays,
  prayer: MoonStar,
  money: Wallet,
  task: ListTodo,
  team: Users,
  advice: ChartColumn,
};

const SIZE = 44;
/** Lubang gerigi di keempat sisinya. */
const HOLES = [2, 10, 18, 26, 34, 42].flatMap((at) => [
  [at, 0],
  [at, SIZE],
  [0, at],
  [SIZE, at],
]);

/** Perangko bergambar jenisnya: biru penuh selama belum dibaca, lalu memudar. */
export function Stamp({ kind, fresh }: { kind: NoticeKind; fresh: boolean }) {
  const Icon = ICONS[kind];
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative mt-1 grid size-11 shrink-0 place-items-center',
        fresh ? 'text-sky-foreground' : 'text-sky',
      )}
    >
      <svg viewBox={`0 0 ${String(SIZE)} ${String(SIZE)}`} className="absolute inset-0 size-11">
        <rect width={SIZE} height={SIZE} className={fresh ? 'fill-sky' : 'fill-sky-soft'} />
        {HOLES.map(([x, y]) => (
          <circle
            key={`${String(x)}-${String(y)}`}
            cx={x}
            cy={y}
            r="2.3"
            className="fill-background"
          />
        ))}
      </svg>
      <Icon className="relative size-5" strokeWidth={1.75} />
    </span>
  );
}
