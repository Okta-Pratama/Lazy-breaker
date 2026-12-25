import { DESIGN_FONT } from './design';
import {
  PALETTE,
  type ElementSkeleton,
  type LabelSkeleton,
  type ShapeSkeleton,
  type TextSkeleton,
} from './skeleton';

/** Disimpan di kolom `whiteboards.template`. */
export const TEMPLATE_IDS = [
  'blank',
  'cornell',
  'mindmap',
  'weekly',
  'brainstorm',
  'kanban',
] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

/**
 * Teks di template adalah teks UI, jadi datang dari i18n aplikasi
 * (`workspace.templates.<id>.<kunci>`); core hanya mengatur tata letak.
 */
export const TEMPLATE_LABEL_KEYS = {
  blank: [],
  cornell: ['title', 'cues', 'cuesHint', 'notes', 'notesHint', 'summary', 'summaryHint'],
  mindmap: ['center', 'branch1', 'branch2', 'branch3', 'branch4'],
  weekly: ['title', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
  brainstorm: ['ask', 'question', 'collect', 'idea', 'pick', 'picked'],
  kanban: ['todo', 'doing', 'done', 'card', 'cardDoing', 'cardDone'],
} as const satisfies Record<TemplateId, readonly string[]>;

export type TemplateLabels<T extends TemplateId> = Record<
  (typeof TEMPLATE_LABEL_KEYS)[T][number],
  string
>;

export const isTemplateId = (value: unknown): value is TemplateId =>
  typeof value === 'string' && (TEMPLATE_IDS as readonly string[]).includes(value);

type NewId = () => string;

/** Sama dengan komponen Rancang: garis tipis dan rapi, sudut secukupnya, huruf yang mudah dibaca. */
const rounded = { type: 3, value: 10 } as const;
const LINE = '#adb5bd';
const HINT = '#6b7280';
const SKY = '#e3f1fc';
const SOFT = '#f3f4f6';
const WHITE = '#ffffff';

function box(
  newId: NewId,
  x: number,
  y: number,
  width: number,
  height: number,
  backgroundColor: string,
  label?: LabelSkeleton,
): ShapeSkeleton {
  return {
    id: newId(),
    type: 'rectangle',
    x,
    y,
    width,
    height,
    strokeColor: LINE,
    strokeWidth: 1,
    roughness: 0,
    backgroundColor,
    fillStyle: 'solid',
    roundness: rounded,
    ...(label ? { label: { fontFamily: DESIGN_FONT, ...label } } : {}),
  };
}

const heading = (
  newId: NewId,
  x: number,
  y: number,
  text: string,
  fontSize = 20,
): TextSkeleton => ({
  id: newId(),
  type: 'text',
  x,
  y,
  text,
  fontSize,
  fontFamily: DESIGN_FONT,
  strokeColor: PALETTE.stroke,
});

/** Petunjuk di dalam kotak: ketuk dua kali lalu ganti dengan isinya. */
const hint = (text: string, place: Partial<LabelSkeleton> = {}): LabelSkeleton => ({
  text,
  fontSize: 16,
  strokeColor: HINT,
  ...place,
});
const TOP_LEFT = { verticalAlign: 'top', textAlign: 'left' } as const;

/** Rangkuman materi (Cornell): kata kunci di kiri, catatan di kanan, ringkasan di bawah. */
function cornell(l: TemplateLabels<'cornell'>, newId: NewId): ElementSkeleton[] {
  return [
    heading(newId, 0, 0, l.title, 28),
    heading(newId, 0, 68, l.cues),
    heading(newId, 264, 68, l.notes),
    box(newId, 0, 104, 240, 360, SKY, hint(l.cuesHint, TOP_LEFT)),
    box(newId, 264, 104, 536, 360, WHITE, hint(l.notesHint, TOP_LEFT)),
    heading(newId, 0, 492, l.summary),
    box(newId, 0, 528, 800, 112, SOFT, hint(l.summaryHint, TOP_LEFT)),
  ];
}

const CENTER = { x: 290, y: 150, width: 240, height: 100 } as const;
const BRANCH = { width: 220, height: 72 } as const;

/** Peta pikiran: topik di tengah, dua cabang di tiap sisi. */
function mindmap(l: TemplateLabels<'mindmap'>, newId: NewId): ElementSkeleton[] {
  const center: ShapeSkeleton = {
    ...box(newId, CENTER.x, CENTER.y, CENTER.width, CENTER.height, SKY, {
      text: l.center,
      fontSize: 22,
      strokeColor: PALETTE.stroke,
    }),
    type: 'ellipse',
    roundness: null,
  };
  const elements: ElementSkeleton[] = [center];
  const branches: [string, number, number][] = [
    [l.branch1, 0, 0],
    [l.branch2, 600, 0],
    [l.branch3, 0, 328],
    [l.branch4, 600, 328],
  ];
  const cx = CENTER.x + CENTER.width / 2;
  const cy = CENTER.y + CENTER.height / 2;
  for (const [text, x, y] of branches) {
    const node = box(newId, x, y, BRANCH.width, BRANCH.height, WHITE, {
      text,
      fontSize: 18,
      strokeColor: PALETTE.stroke,
    });
    // Garisnya dari tepi ke tepi: bila dari titik tengah, garis menembus tulisannya.
    const toX = x < cx ? x + BRANCH.width : x;
    const toY = y + BRANCH.height / 2;
    const scale = 1 / Math.hypot((toX - cx) / (CENTER.width / 2), (toY - cy) / (CENTER.height / 2));
    const fromX = cx + (toX - cx) * scale;
    const fromY = cy + (toY - cy) * scale;
    elements.push(node, {
      id: newId(),
      type: 'arrow',
      x: fromX,
      y: fromY,
      width: Math.abs(toX - fromX),
      height: Math.abs(toY - fromY),
      points: [
        [0, 0],
        [toX - fromX, toY - fromY],
      ],
      strokeColor: LINE,
      strokeWidth: 2,
      roughness: 0,
      endArrowhead: null,
      start: { id: center.id },
      end: { id: node.id },
    });
  }
  return elements;
}

/** Rencana mingguan: judul + satu kolom untuk setiap hari. */
function weekly(l: TemplateLabels<'weekly'>, newId: NewId): ElementSkeleton[] {
  const days = [l.mon, l.tue, l.wed, l.thu, l.fri, l.sat, l.sun];
  return [
    heading(newId, 0, 0, l.title, 28),
    ...days.map((text, i) =>
      box(newId, i * 172, 64, 160, 420, i >= 5 ? SOFT : WHITE, {
        text,
        verticalAlign: 'top',
        fontSize: 18,
        strokeColor: PALETTE.stroke,
      }),
    ),
  ];
}

/** Kumpulkan ide: pertanyaan, enam catatan, lalu tempat untuk yang dipilih. */
function brainstorm(l: TemplateLabels<'brainstorm'>, newId: NewId): ElementSkeleton[] {
  const notes = [0, 1, 2, 3, 4, 5].map((i) =>
    box(newId, (i % 3) * 272, 192 + Math.floor(i / 3) * 132, 256, 116, SKY, hint(l.idea)),
  );
  return [
    heading(newId, 0, 0, l.ask),
    box(newId, 0, 36, 800, 72, WHITE, hint(l.question)),
    heading(newId, 0, 148, l.collect),
    ...notes,
    heading(newId, 0, 480, l.pick),
    box(newId, 0, 516, 800, 96, SOFT, hint(l.picked)),
  ];
}

/** Alur tugas: tiga kolom; kartu contohnya menjelaskan cara memakainya. */
function kanban(l: TemplateLabels<'kanban'>, newId: NewId): ElementSkeleton[] {
  const columns: [string, string][] = [
    [l.todo, l.card],
    [l.doing, l.cardDoing],
    [l.done, l.cardDone],
  ];
  return columns.flatMap(([title, card], i) => [
    box(newId, i * 276, 0, 260, 460, SOFT, {
      text: title,
      verticalAlign: 'top',
      fontSize: 18,
      strokeColor: PALETTE.stroke,
    }),
    box(newId, i * 276 + 16, 52, 228, 84, WHITE, hint(card)),
  ]);
}

/** Elemen awal papan baru (06 §3). */
export function buildTemplate<T extends TemplateId>(
  id: T,
  labels: TemplateLabels<T>,
  newId: NewId,
): ElementSkeleton[] {
  // Kunci label per template sudah dijamin tipe `TemplateLabels<T>`; cast hanya karena TS
  // tidak menyempitkan generic di dalam switch.
  switch (id) {
    case 'cornell':
      return cornell(labels as TemplateLabels<'cornell'>, newId);
    case 'mindmap':
      return mindmap(labels as TemplateLabels<'mindmap'>, newId);
    case 'weekly':
      return weekly(labels as TemplateLabels<'weekly'>, newId);
    case 'brainstorm':
      return brainstorm(labels as TemplateLabels<'brainstorm'>, newId);
    case 'kanban':
      return kanban(labels as TemplateLabels<'kanban'>, newId);
    default:
      return [];
  }
}
