import type { TemplateId } from '@lazy-breaker/core';
import {
  CalendarRange,
  Columns3,
  NotebookPen,
  Square,
  StickyNote,
  Workflow,
  type LucideIcon,
} from 'lucide-react';

export const TEMPLATE_ICONS: Record<TemplateId, LucideIcon> = {
  blank: Square,
  cornell: NotebookPen,
  mindmap: Workflow,
  weekly: CalendarRange,
  brainstorm: StickyNote,
  kanban: Columns3,
};
