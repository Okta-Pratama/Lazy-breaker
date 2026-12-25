import { z } from 'zod';
import type { SpaceActivityRow } from '../schemas';

/**
 * Riwayat ruang tim → teks yang bisa diterjemahkan, dan kejadian yang perlu notifikasi lokal
 * (11-fitur-tim §4). Baris riwayat ditulis trigger server; isi `payload` tetap divalidasi karena
 * datang dari luar.
 */
const payloadSchema = z
  .object({
    title: z.string(),
    board_id: z.string(),
    assignee_id: z.string().nullable(),
    from: z.string().nullable(),
    to: z.string().nullable(),
    excerpt: z.string(),
    mentions: z.array(z.string()),
    role: z.string(),
    active_seconds: z.number(),
    idle_seconds: z.number(),
    kept_seconds: z.number(),
  })
  .partial();
type Payload = z.infer<typeof payloadSchema>;

function readPayload(raw: unknown): Payload {
  if (typeof raw !== 'object' || raw === null) return {};
  // Validasi per kolom supaya satu kolom rusak tidak membuang kolom lain.
  const out: Record<string, unknown> = {};
  for (const [key, schema] of Object.entries(payloadSchema.shape)) {
    const parsed = schema.safeParse((raw as Record<string, unknown>)[key]);
    if (parsed.success && parsed.data !== undefined) out[key] = parsed.data;
  }
  return out;
}

export interface ActivityView {
  /** Kunci i18n, mis. `spaces.activity.card_moved`. */
  key: string;
  params: Record<string, string>;
  cardId: string | null;
  boardId: string | null;
  /** Lama kerja sesi yang selesai; UI yang menuliskannya ("1 jam 5 mnt"). */
  durationSeconds?: number;
}

/** `nameOf` dipanggil untuk pelaku & anggota (null = sistem); UI mengembalikan "Kamu" untuk diri sendiri. */
export function describeActivity(
  row: SpaceActivityRow,
  nameOf: (userId: string | null) => string,
): ActivityView {
  const p = readPayload(row.payload);
  const actor = nameOf(row.user_id);
  const isCard = row.ref_table === 'cards';
  const view = (params: Record<string, string>): ActivityView => ({
    key: `spaces.activity.${row.kind}`,
    params,
    cardId: isCard ? row.ref_id : null,
    boardId: isCard ? (p.board_id ?? null) : null,
  });
  const title = p.title ?? '';
  switch (row.kind) {
    case 'card_created':
    case 'card_completed':
      return view({ actor, title });
    case 'card_moved':
      return view({ actor, title, from: p.from ?? '', to: p.to ?? '' });
    case 'card_assigned':
      return p.assignee_id !== undefined && p.assignee_id === row.user_id
        ? { ...view({ actor, title }), key: 'spaces.activity.card_taken' }
        : view({ actor, title, assignee: nameOf(p.assignee_id ?? null) });
    case 'comment_added':
      return view({ actor, title, excerpt: p.excerpt ?? '' });
    case 'member_joined':
      return view({ actor, member: nameOf(row.ref_id), role: p.role ?? '' });
    case 'member_left':
    case 'member_removed':
      return view({ actor, member: nameOf(row.ref_id) });
    case 'member_role_changed':
      return view({
        actor,
        member: nameOf(row.ref_id),
        fromRole: p.from ?? '',
        toRole: p.to ?? '',
      });
    case 'session_started':
      return view({ actor, title });
    case 'session_finished':
      return { ...view({ actor, title }), durationSeconds: p.active_seconds ?? 0 };
    case 'idle_discarded':
      return view({ actor, title, minutes: String(Math.round((p.idle_seconds ?? 0) / 60)) });
    case 'idle_kept':
      return view({ actor, title, minutes: String(Math.round((p.kept_seconds ?? 0) / 60)) });
  }
}

export type SpaceNotificationKind = 'assigned' | 'mentioned' | 'my_card_done';

export interface SpaceNotification {
  /** Id baris riwayat (dipakai agar notifikasi yang sama tidak muncul dua kali). */
  id: string;
  kind: SpaceNotificationKind;
  spaceId: string;
  cardId: string | null;
  boardId: string | null;
  title: string;
  actorId: string | null;
  createdAt: string;
}

/** Kejadian di riwayat yang menyangkut saya dan bukan perbuatan saya sendiri. */
export function notificationsFor(
  rows: readonly SpaceActivityRow[],
  meId: string,
): SpaceNotification[] {
  const out: SpaceNotification[] = [];
  for (const row of rows) {
    if (row.user_id === meId) continue;
    const p = readPayload(row.payload);
    let kind: SpaceNotificationKind | null = null;
    if (row.kind === 'card_assigned' && p.assignee_id === meId) kind = 'assigned';
    else if (row.kind === 'comment_added' && p.mentions?.includes(meId)) kind = 'mentioned';
    else if (row.kind === 'card_completed' && p.assignee_id === meId) kind = 'my_card_done';
    if (!kind) continue;
    out.push({
      id: row.id,
      kind,
      spaceId: row.space_id,
      cardId: row.ref_table === 'cards' ? row.ref_id : null,
      boardId: p.board_id ?? null,
      title: p.title ?? '',
      actorId: row.user_id,
      createdAt: row.created_at,
    });
  }
  return out;
}
