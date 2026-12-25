import {
  docText,
  MAIN_BOX,
  MAIN_Y,
  TEXT_RIGHT,
  TEXT_X,
  touchBox,
  type Cover,
  type DocNode,
  type PageBoxes,
} from '@lazy-breaker/core';
import type { TFunction } from 'i18next';
import type { NotebookRow } from './hooks';

export type NotebookTemplate = NotebookRow['template'];
export const TEMPLATES: readonly NotebookTemplate[] = ['lecture', 'prd', 'meeting', 'blank'];

export const TEMPLATE_COVER: Record<NotebookTemplate, Cover> = {
  lecture: 'charcoal',
  prd: 'sky',
  meeting: 'slate',
  blank: 'paper',
};

const PRD = ['problem', 'goal', 'users', 'features', 'measure', 'outside'] as const;
const MEETING = ['people', 'topics', 'decisions'] as const;

const blank: DocNode = { type: 'paragraph' };
const heading = (text: string): DocNode => ({
  type: 'heading',
  attrs: { level: 2 },
  content: [{ type: 'text', text }],
});

export const mainFrame = { x: TEXT_X, y: MAIN_Y, w: TEXT_RIGHT - TEXT_X };

/** Isi awal sebuah halaman. PRD hanya di halaman pertama; catatan rapat di setiap rapat. */
export function starterBoxes(
  template: NotebookTemplate,
  first: boolean,
  device: string,
  t: TFunction,
): PageBoxes {
  const sections =
    template === 'prd' && first
      ? PRD.flatMap((key) => [heading(t(`notebooks.prd.${key}`)), blank, blank])
      : template === 'meeting'
        ? [
            ...MEETING.flatMap((key) => [heading(t(`notebooks.meeting.${key}`)), blank, blank]),
            heading(t('notebooks.meeting.next')),
            {
              type: 'taskList',
              content: [{ type: 'taskItem', attrs: { checked: false }, content: [blank] }],
            },
          ]
        : [];
  if (sections.length === 0) return {};
  const doc: DocNode = { type: 'doc', content: sections };
  const box = { id: MAIN_BOX, v: {}, kind: 'text', ...mainFrame, doc, text: docText(doc) };
  return { [MAIN_BOX]: touchBox(box, device) };
}
