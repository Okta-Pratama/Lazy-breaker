import type { SyncTableName } from '@lazy-breaker/core';
import type { DeadEntry, LazyBreakerDb } from '@lazy-breaker/db';

/** Nama yang dikenal pengguna untuk tiap tabel: kunci `sync.kinds.*`. */
const KINDS: Record<SyncTableName, string> = {
  profiles: 'profile',
  user_settings: 'settings',
  devices: 'device',
  spaces: 'space',
  space_members: 'member',
  events: 'schedule',
  event_exceptions: 'schedule',
  checkins: 'checkin',
  activity_types: 'activityType',
  goals: 'target',
  books: 'book',
  reading_progress: 'reading',
  book_annotations: 'annotation',
  whiteboards: 'whiteboard',
  whiteboard_files: 'whiteboard',
  whiteboard_frames: 'whiteboard',
  design_components: 'whiteboard',
  boards: 'board',
  board_columns: 'column',
  cards: 'task',
  card_comments: 'comment',
  card_attachments: 'attachment',
  space_projects: 'project',
  space_money: 'teamMoney',
  space_activity: 'space',
  activity_sessions: 'focus',
  space_meetings: 'meeting',
  space_meeting_replies: 'meeting',
  notebooks: 'book',
  notebook_pages: 'page',
  guard_apps: 'app',
  app_usage_daily: 'usage',
  quota_ledger: 'usage',
  guard_events: 'usage',
  wake_alarms: 'alarm',
  wake_logs: 'alarm',
  coach_reports: 'report',
  finance_goals: 'saving',
  finance_pockets: 'pocket',
  finance_incomes: 'income',
  finance_expenses: 'expense',
  finance_transfers: 'transfer',
};
const NAMES = ['title', 'name', 'display_name', 'label', 'note', 'body'];

export interface Rejected {
  entry: DeadEntry;
  /** Kunci `sync.kinds.*`. */
  kind: string;
  /** Yang tertulis di datanya, supaya pengguna tahu mana yang dimaksud. */
  name: string | null;
  /** Kunci `sync.reasons.*`. */
  reason: 'forbidden' | 'taken' | 'invalid' | 'notFound' | 'other';
}

function reasonOf(code: string): Rejected['reason'] {
  if (code === '42501') return 'forbidden';
  if (code === '23505') return 'taken';
  if (code.startsWith('23') || code.startsWith('22')) return 'invalid';
  return code === 'PGRST116' ? 'notFound' : 'other';
}

/** Perubahan yang ditolak server, lengkap dengan nama datanya di perangkat ini. */
export async function readRejected(db: LazyBreakerDb): Promise<Rejected[]> {
  const entries = await db.outbox_dead.toArray();
  return Promise.all(
    entries.map(async (entry) => {
      const local = await db.table<Record<string, unknown>>(entry.table).get(entry.rowId);
      const row = local ?? entry.payload;
      const name = NAMES.map((key) => row[key]).find(
        (value) => typeof value === 'string' && value.trim() !== '',
      );
      return {
        entry,
        kind: KINDS[entry.table],
        name: typeof name === 'string' ? name : null,
        reason: reasonOf(entry.code),
      };
    }),
  );
}
