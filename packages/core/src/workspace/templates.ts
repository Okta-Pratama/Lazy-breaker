import { PALETTE, type ElementSkeleton, type ShapeSkeleton } from './skeleton';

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
  cornell: ['title', 'cues', 'notes', 'summary'],
  mindmap: ['center', 'branch1', 'branch2', 'branch3', 'branch4'],
  weekly: ['title', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
  brainstorm: ['topic', 'hint'],
  kanban: ['todo', 'doing', 'done', 'card'],
} as const satisfies Record<TemplateId, readonly string[]>;

export type TemplateLabels<T extends TemplateId> = Record<
  (typeof TEMPLATE_LABEL_KEYS)[T][number],
  string
>;

export const isTemplateId = (value: unknown): value is TemplateId =>
  typeof value === 'string' && (TEMPLATE_IDS as readonly string[]).includes(value);

type NewId = () => string;

const rounded = { type: 3 } as const;

function box(
  newId: NewId,
  x: number,
  y: number,
  width: number,
  height: number,
  extra: Partial<ShapeSkeleton> = {},
): ShapeSkeleton {
  return {
    id: newId(),
    type: 'rectangle',
    x,
    y,
    width,
    height,
    strokeColor: PALETTE.stroke,
    ...extra,
  };
}

/** Catatan Cornell: kolom kata kunci (kiri), catatan (kanan), ringkasan (bawah). */
function cornell(l: TemplateLabels<'cornell'>, newId: NewId): ElementSkeleton[] {
  const top = { verticalAlign: 'top', textAlign: 'left', fontSize: 20 } as const;
  return [
    { id: newId(), type: 'text', x: 0, y: 0, text: l.title, fontSize: 36 },
    box(newId, 0, 70, 240, 520, { label: { text: l.cues, ...top } }),
    box(newId, 240, 70, 560, 520, { label: { text: l.notes, ...top } }),
    box(newId, 0, 590, 800, 180, {
      backgroundColor: PALETTE.gray,
      fillStyle: 'solid',
      label: { text: l.summary, ...top },
    }),
  ];
}

/** Mind map: topik tengah + 4 cabang di empat arah, terhubung panah. */
function mindmap(l: TemplateLabels<'mindmap'>, newId: NewId): ElementSkeleton[] {
  const center: ShapeSkeleton = {
    id: newId(),
    type: 'ellipse',
    x: 300,
    y: 200,
    width: 240,
    height: 120,
    strokeColor: PALETTE.stroke,
    backgroundColor: PALETTE.violet,
    fillStyle: 'solid',
    label: { text: l.center, fontSize: 24 },
  };
  const branches: [string, number, number, string][] = [
    [l.branch1, 0, 0, PALETTE.blue],
    [l.branch2, 640, 0, PALETTE.green],
    [l.branch3, 0, 440, PALETTE.yellow],
    [l.branch4, 640, 440, PALETTE.red],
  ];
  const elements: ElementSkeleton[] = [center];
  for (const [text, x, y, color] of branches) {
    const node = box(newId, x, y, 200, 80, {
      backgroundColor: color,
      fillStyle: 'solid',
      roundness: rounded,
      label: { text },
    });
    const fromX = center.x + center.width / 2;
    const fromY = center.y + center.height / 2;
    const toX = node.x + node.width / 2;
    const toY = node.y + node.height / 2;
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
      strokeColor: PALETTE.stroke,
      start: { id: center.id },
      end: { id: node.id },
    });
  }
  return elements;
}

/** Rencana mingguan: judul + 7 kolom Senin–Minggu. */
function weekly(l: TemplateLabels<'weekly'>, newId: NewId): ElementSkeleton[] {
  const days = [l.mon, l.tue, l.wed, l.thu, l.fri, l.sat, l.sun];
  return [
    { id: newId(), type: 'text', x: 0, y: 0, text: l.title, fontSize: 36 },
    ...days.map((day, i) =>
      box(newId, i * 200, 70, 200, 420, {
        backgroundColor: i >= 5 ? PALETTE.gray : 'transparent',
        fillStyle: 'solid',
        label: { text: day, verticalAlign: 'top', fontSize: 20 },
      }),
    ),
  ];
}

/** Diskusi/brainstorm: topik di tengah, 6 catatan tempel kosong di sekelilingnya. */
function brainstorm(l: TemplateLabels<'brainstorm'>, newId: NewId): ElementSkeleton[] {
  const notes: [number, number][] = [
    [0, 0],
    [260, 0],
    [520, 0],
    [0, 380],
    [260, 380],
    [520, 380],
  ];
  return [
    {
      id: newId(),
      type: 'diamond',
      x: 220,
      y: 200,
      width: 300,
      height: 160,
      strokeColor: PALETTE.stroke,
      backgroundColor: PALETTE.blue,
      fillStyle: 'solid',
      label: { text: l.topic, fontSize: 24 },
    },
    ...notes.map(([x, y]) =>
      box(newId, x, y, 200, 160, { backgroundColor: PALETTE.yellow, fillStyle: 'solid' }),
    ),
    {
      id: newId(),
      type: 'text',
      x: 0,
      y: 580,
      text: l.hint,
      fontSize: 16,
      strokeColor: PALETTE.muted,
    },
  ];
}

/** Sketsa kanban: 3 kolom + satu kartu contoh. */
function kanban(l: TemplateLabels<'kanban'>, newId: NewId): ElementSkeleton[] {
  const columns = [l.todo, l.doing, l.done];
  return [
    ...columns.map((title, i) =>
      box(newId, i * 280, 0, 260, 520, {
        backgroundColor: PALETTE.gray,
        fillStyle: 'solid',
        roundness: rounded,
        label: { text: title, verticalAlign: 'top', fontSize: 20 },
      }),
    ),
    box(newId, 20, 60, 220, 80, {
      backgroundColor: '#ffffff',
      fillStyle: 'solid',
      roundness: rounded,
      label: { text: l.card, fontSize: 16 },
    }),
  ];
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
