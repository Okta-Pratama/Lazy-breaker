import type { PlanKind } from '@lazy-breaker/core';
import { AlarmClock, CalendarDays, SquareCheck, type LucideIcon } from 'lucide-react';

export const PLAN_ICONS: Readonly<Record<PlanKind, LucideIcon>> = {
  task: SquareCheck,
  event: CalendarDays,
  alarm: AlarmClock,
};
