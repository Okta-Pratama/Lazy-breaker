import { z } from 'zod';
import {
  challengeTypeSchema,
  guardModeSchema,
  isKnownChallengeType,
  prayerNameSchema,
} from './settings';

/**
 * Skema baris untuk tabel yang disinkronkan (sumber: supabase/migrations, 02-database §6).
 * Dipakai untuk memvalidasi data dari Supabase dan Dexie sebelum masuk ke aplikasi.
 * Enum mengikuti `check (... in (...))` di SQL persis.
 */

const uuid = z.uuid();
const timestamp = z.iso.datetime({ offset: true });
const date = z.iso.date();
const time = z.iso.time();
const json = z.record(z.string(), z.unknown());
const nullable = <T extends z.ZodType>(schema: T) => schema.nullable();

/** Kolom sinkronisasi standar (01-arsitektur §4.2). */
const owned = {
  id: uuid,
  user_id: uuid,
  created_at: timestamp,
  updated_at: timestamp,
};
const syncable = { ...owned, deleted_at: nullable(timestamp) };

// ---------- Inti ----------
/** Motif sampul profil dan buku sendiri. */
export const COVERS = ['charcoal', 'paper', 'sky', 'slate'] as const;
export type Cover = (typeof COVERS)[number];

export const profilesRowSchema = z.object({
  id: uuid, // = auth.users.id
  display_name: nullable(z.string().max(60)),
  avatar_path: nullable(z.string()),
  // Baris di perangkat dari versi lama belum punya kolom-kolom ini.
  headline: nullable(z.string().max(60)).default(null),
  bio: nullable(z.string().max(240)).default(null),
  cover: z.enum(COVERS).default('charcoal'),
  show_stats: z.boolean().default(false),
  timezone: z.string().min(1),
  locale: z.enum(['id', 'en']),
  day_start_time: time,
  latitude: nullable(z.number().min(-90).max(90)),
  longitude: nullable(z.number().min(-180).max(180)),
  city: nullable(z.string()),
  onboarding_completed: z.boolean(),
  created_at: timestamp,
  updated_at: timestamp,
});

export const userSettingsRowSchema = z.object({
  user_id: uuid, // primary key
  schedule: json,
  guard: json,
  productivity: json,
  wakeup: json,
  coach: json,
  ui: json,
  // Fase 5D. Baris lokal dari sebelum migration belum punya kolom ini.
  finance: json.default({}),
  assistant: json.default({}),
  created_at: timestamp,
  updated_at: timestamp,
});

export const devicePlatformSchema = z.enum(['android', 'windows', 'web']);

export const devicesRowSchema = z.object({
  ...syncable,
  platform: devicePlatformSchema,
  name: z.string().min(1),
  app_version: nullable(z.string()),
  os_version: nullable(z.string()),
  capabilities: json,
  last_seen_at: nullable(timestamp),
});

// ---------- Jadwal ----------
export const eventsRowSchema = z.object({
  ...syncable,
  kind: z.enum(['routine', 'recurring', 'step', 'once', 'sleep']),
  title: z.string().min(1).max(120),
  description: nullable(z.string()),
  category: z.string().min(1),
  color: nullable(z.string()),
  icon: nullable(z.string()),
  timezone: z.string().min(1),
  start_date: date,
  start_time: nullable(time),
  duration_minutes: z.number().int().min(1).max(1440),
  all_day: z.boolean(),
  rrule: nullable(z.string()),
  until_date: nullable(date),
  anchor_event_id: nullable(uuid),
  anchor_offset_minutes: nullable(z.number().int()),
  chain_order: nullable(z.number().int()),
  priority: z.number().int().min(1).max(3),
  guard_mode: guardModeSchema,
  reminder_offsets: z.array(z.number().int()),
  location: nullable(z.string()),
  is_active: z.boolean(),
});

export const eventExceptionsRowSchema = z.object({
  ...syncable,
  event_id: uuid,
  occurrence_date: date,
  action: z.enum(['skip', 'reschedule']),
  new_start_time: nullable(time),
  new_duration_minutes: nullable(z.number().int().min(1).max(1440)),
  note: nullable(z.string()),
});

export const checkinsRowSchema = z.object({
  ...syncable,
  source: z.enum(['event', 'prayer', 'sleep', 'wake']),
  event_id: nullable(uuid),
  prayer: nullable(prayerNameSchema),
  occurrence_date: date,
  status: z.enum(['done', 'late', 'missed', 'skipped']),
  checked_at: timestamp,
  note: nullable(z.string()),
});

// ---------- Produktivitas ----------
export const activityTypesRowSchema = z.object({
  ...syncable,
  slug: z.string().regex(/^[a-z0-9-]{2,40}$/),
  name: z.string().min(1),
  icon: nullable(z.string()),
  color: nullable(z.string()),
  is_productive: z.boolean(),
  weight: z.number().min(0).max(2),
  position: z.number().int(),
});

export const goalsRowSchema = z.object({
  ...syncable,
  activity_type_id: nullable(uuid),
  period: z.enum(['daily', 'weekly']),
  target_minutes: z.number().int().min(5).max(10080),
  is_active: z.boolean(),
});

// ---------- Ruang (Fase 4 & 5B, 11-fitur-tim §7) ----------
export const spaceRoleSchema = z.enum(['owner', 'admin', 'editor', 'viewer']);

export const spacesRowSchema = z.object({
  ...syncable,
  kind: z.enum(['personal', 'team']),
  name: z.string().min(1).max(60),
  color: nullable(z.string()),
  settings: json,
});

export const spaceMembersRowSchema = z.object({
  ...syncable,
  space_id: uuid,
  role: spaceRoleSchema,
  consented_at: nullable(timestamp),
  joined_at: timestamp,
});

/** Kolom isi ruang: `user_id` = pembuat baris, `space_id` = ruangnya (About #72). */
const inSpace = { ...syncable, space_id: uuid };

/** Komentar kartu (5B). `user_id` = penulis; `mentions` = anggota yang disebut. */
export const cardCommentsRowSchema = z.object({
  ...syncable,
  space_id: uuid,
  card_id: uuid,
  body: z.string().min(1).max(4000),
  mentions: z.array(uuid),
});

/** Lampiran tugas (About #249): berkas di bucket `card-files`, atau tautan. */
export const cardAttachmentsRowSchema = z.object({
  ...inSpace,
  card_id: uuid,
  name: z.string().min(1).max(200),
  // Hanya http(s): tautan dari anggota lain tidak boleh menjalankan skrip saat ditekan.
  url: z
    .string()
    .max(2000)
    .regex(/^https?:\/\/\S+$/i)
    .nullable(),
  file_path: z.string().max(300).nullable(),
  mime_type: z.string().max(150).nullable(),
  size_bytes: z.int().nonnegative().nullable(),
});

/** Rapat tim (About #180). `user_id` = pembuat; waktunya jam dinding di `timezone`. */
export const spaceMeetingsRowSchema = z.object({
  ...inSpace,
  title: z.string().min(1).max(120),
  timezone: z.string().min(1),
  start_date: date,
  start_time: time,
  duration_minutes: z.number().int().min(1).max(1440),
  rrule: nullable(z.string()),
  until_date: nullable(date),
  location: nullable(z.string()),
  link: nullable(z.string()),
});

/** Buku sendiri (About #182). */
export const notebooksRowSchema = z.object({
  ...inSpace,
  title: z.string().min(1).max(120),
  template: z.enum(['lecture', 'prd', 'meeting', 'blank']),
  cover: z.enum(COVERS),
  linked_event_id: nullable(uuid),
  linked_meeting_id: nullable(uuid),
});

/** Satu kotak di halaman; `v` = berapa kali tiap perangkat mengubahnya. */
export const pageBoxSchema = z.looseObject({
  id: z.string().min(1),
  v: z.record(z.string(), z.number()),
  deleted: z.boolean().optional(),
  text: z.string().optional(),
  x: z.number().optional(),
  y: z.number().optional(),
});

export const notebookPagesRowSchema = z.object({
  ...inSpace,
  notebook_id: uuid,
  chapter: nullable(z.string()),
  title: nullable(z.string()),
  position: z.number(),
  content: z.object({ boxes: z.record(z.string(), pageBoxSchema) }),
  plain_text: z.string(),
});

export const meetingAnswerSchema = z.enum(['yes', 'maybe', 'no']);
export type MeetingAnswer = z.infer<typeof meetingAnswerSchema>;

/** Jawaban satu anggota, berlaku untuk seluruh pengulangan rapatnya. */
export const spaceMeetingRepliesRowSchema = z.object({
  ...inSpace,
  meeting_id: uuid,
  answer: meetingAnswerSchema,
});

export const spaceActivityKindSchema = z.enum([
  'card_created',
  'card_moved',
  'card_completed',
  'card_assigned',
  'comment_added',
  'member_joined',
  'member_left',
  'member_removed',
  'member_role_changed',
  // 5C: tracking tim.
  'session_started',
  'session_finished',
  'idle_discarded',
  'idle_kept',
]);

/** Riwayat ruang tim (5B): hanya ditambah, ditulis trigger server. `user_id` = pelaku. */
export const spaceActivityRowSchema = z.object({
  id: uuid,
  space_id: uuid,
  user_id: nullable(uuid),
  kind: spaceActivityKindSchema,
  ref_table: z.string(),
  ref_id: nullable(uuid),
  payload: json,
  created_at: timestamp,
  updated_at: timestamp,
});

export const boardsRowSchema = z.object({
  ...inSpace,
  title: z.string().min(1).max(80),
  description: nullable(z.string()),
  color: nullable(z.string()),
  position: z.number(),
  is_archived: z.boolean(),
});

export const boardColumnsRowSchema = z.object({
  ...inSpace,
  board_id: uuid,
  title: z.string().min(1).max(60),
  position: z.number(),
  wip_limit: nullable(z.number().int().positive()),
  is_done_column: z.boolean(),
});

/** Isi `cards.checklist` (jsonb). Butir yang rusak dibuang saat dibaca (`parseChecklist`). */
export const checklistItemSchema = z
  .object({
    id: z.string().min(1),
    text: z.string().max(200),
    done: z.boolean(),
    /** Baris ini judul: butir sesudahnya milik checklist itu (About #250). */
    title: z.literal(true).optional(),
  })
  .refine((row) => row.title === true || row.text.length > 0);
export type ChecklistItem = z.infer<typeof checklistItemSchema>;

export const cardsRowSchema = z.object({
  ...inSpace,
  board_id: uuid,
  column_id: uuid,
  title: z.string().min(1).max(200),
  description: nullable(z.string()),
  activity_type_id: nullable(uuid),
  priority: z.number().int().min(1).max(3),
  labels: z.array(z.string()),
  checklist: z.array(z.unknown()),
  due_at: nullable(timestamp),
  estimate_minutes: nullable(z.number().int().positive()),
  position: z.number(),
  completed_at: nullable(timestamp),
  linked_whiteboard_id: nullable(uuid),
  // Baris lokal dari sebelum migration papan rancangan belum punya kolom ini.
  linked_whiteboard_frame_id: nullable(uuid).default(null),
  linked_book_id: nullable(uuid),
  assignee_id: nullable(uuid),
});

export const activitySessionsRowSchema = z.object({
  ...inSpace,
  device_id: nullable(uuid),
  activity_type_id: uuid,
  card_id: nullable(uuid),
  book_id: nullable(uuid),
  whiteboard_id: nullable(uuid),
  source: z.enum(['timer', 'pomodoro', 'manual', 'reader', 'workspace', 'auto']),
  started_at: timestamp,
  ended_at: nullable(timestamp),
  paused_seconds: z.number().int().min(0),
  active_seconds: nullable(z.number().int().min(0)),
  note: nullable(z.string()),
  focus_rating: nullable(z.number().int().min(1).max(5)),
  idle_seconds: z.number().int().min(0),
  idle_kept_seconds: z.number().int().min(0),
});

// ---------- Buku ----------
export const booksRowSchema = z.object({
  ...syncable,
  title: z.string().min(1),
  author: nullable(z.string()),
  language: z.string().min(1),
  format: z.enum(['epub', 'pdf', 'txt', 'md']),
  /** Buku pengguna selalu berasal dari katalog admin (About #62). */
  source: z.literal('catalog'),
  catalog_id: uuid,
  /** Disalin dari katalog supaya buku tetap bisa dibuka offline. */
  file_path: z.string().startsWith('catalog/'),
  cover_path: nullable(z.string().startsWith('catalog/')),
  file_size_bytes: nullable(z.number().int().min(0)),
  total_pages: nullable(z.number().int().positive()),
});

export const readingProgressRowSchema = z.object({
  ...syncable,
  book_id: uuid,
  /** Perangkat yang terakhir menulis progres (tawaran "lanjutkan dari…", 07 §3.3). */
  device_id: nullable(uuid),
  location: nullable(z.string()),
  percent: z.number().min(0).max(100),
  last_read_at: nullable(timestamp),
  finished_at: nullable(timestamp),
});

export const bookAnnotationsRowSchema = z.object({
  ...syncable,
  book_id: uuid,
  kind: z.enum(['bookmark', 'highlight', 'note']),
  location: z.string(),
  excerpt: nullable(z.string()),
  note: nullable(z.string()),
  color: nullable(z.string()),
});

// ---------- Workspace ----------
export const whiteboardsRowSchema = z.object({
  ...inSpace,
  title: z.string(),
  scene: json,
  scene_path: nullable(z.string()),
  thumbnail_path: nullable(z.string()),
  template: nullable(z.string()),
  version: z.number().int().min(1),
  is_pinned: z.boolean(),
  lock_user_id: nullable(uuid),
  lock_expires_at: nullable(timestamp),
});

export const whiteboardFilesRowSchema = z.object({
  ...inSpace,
  whiteboard_id: uuid,
  excalidraw_file_id: z.string().min(1),
  storage_path: z.string().min(1),
  mime_type: z.string().min(1),
  size_bytes: nullable(z.number().int().min(0)),
});

/** Bingkai papan tulis yang tampil sebagai sampul kartu; gambarnya di bucket whiteboard-files. */
export const whiteboardFramesRowSchema = z.object({
  ...inSpace,
  whiteboard_id: uuid,
  element_id: z.string().min(1).max(100),
  name: z.string().max(200),
  width: z.number().int().min(0),
  height: z.number().int().min(0),
  image_path: nullable(z.string()),
  image_dark_path: nullable(z.string()),
  content_hash: z.string(),
  scene_version: z.number().int().min(0),
  removed_at: nullable(timestamp),
});

/** Potongan rancangan milik sendiri; `content` = SavedDesign (workspace/saved.ts). */
export const designComponentsRowSchema = z.object({
  ...syncable,
  name: z.string().min(1),
  content: json,
});

// ---------- Lazy Guard ----------
export const guardAppsRowSchema = z.object({
  ...syncable,
  device_id: uuid,
  app_id: z.string().min(1),
  display_name: z.string().min(1),
  category: z.enum(['game', 'social', 'video', 'chat', 'browser', 'other']),
  is_limited: z.boolean(),
  daily_cap_minutes: nullable(z.number().int().min(0).max(1440)),
});

/** Tabel log: hanya ditambah, tanpa deleted_at. */
export const appUsageDailyRowSchema = z.object({
  ...owned,
  device_id: uuid,
  usage_date: date,
  app_id: z.string().min(1),
  foreground_seconds: z.number().int().min(0).max(86400),
  launches: z.number().int().min(0),
  blocked_count: z.number().int().min(0),
  is_limited: z.boolean(),
});

export const quotaReasonSchema = z.enum([
  'base',
  'earned_productive',
  'bonus_wake',
  'bonus_sleep',
  'bonus_streak',
  'penalty_overuse',
  'penalty_sleep_violation',
  'penalty_missed_event',
  'penalty_guard_off',
  'emergency_unlock',
  'coach_adjust',
  'manual_adjust',
  'rollover',
]);

export const quotaLedgerRowSchema = z.object({
  ...syncable,
  ledger_date: date,
  delta_minutes: z.number().int().min(-1440).max(1440),
  reason: quotaReasonSchema,
  ref_table: nullable(z.string()),
  ref_id: nullable(uuid),
  note: nullable(z.string()),
  created_by: z.enum(['engine', 'user', 'coach']),
});

export const guardEventsRowSchema = z.object({
  ...owned,
  device_id: uuid,
  occurred_at: timestamp,
  kind: z.enum([
    'blocked',
    'warning',
    'emergency_unlock',
    'quota_exhausted',
    'lazy_lock',
    'permission_revoked',
    'service_stopped',
    'service_started',
  ]),
  app_id: nullable(z.string()),
  details: json,
});

// ---------- Keuangan (Fase 5D, 12-fitur-keuangan §8) ----------
/** Rupiah bulat. */
const rupiah = z.number().int().refine(Number.isSafeInteger);
const note = nullable(z.string().max(200));

/** Project tim, wadah catatan uangnya (About #251). */
export const spaceProjectsRowSchema = z.object({
  ...inSpace,
  name: z.string().min(1).max(80),
  budget: rupiah.positive().nullable(),
});

/** Uang masuk atau keluar milik tim; `user_id` = pencatatnya, tanpa project = Umum. */
export const spaceMoneyRowSchema = z.object({
  ...inSpace,
  project_id: uuid.nullable(),
  card_id: uuid.nullable(),
  kind: z.enum(['in', 'out']),
  amount: rupiah.positive(),
  entry_date: z.iso.date(),
  note,
  receipt_path: z.string().max(300).nullable(),
  receipt_name: z.string().max(200).nullable(),
  receipt_type: z.string().max(150).nullable(),
});

export const financeGoalsRowSchema = z.object({
  ...syncable,
  name: z.string().min(1).max(60),
  target_amount: rupiah.positive(),
  due_date: nullable(date),
  is_done: z.boolean(),
});

export const financePocketRuleSchema = z.enum(['fixed', 'percent', 'remainder']);
export const financeRolloverSchema = z.enum(['carry', 'to_goal', 'reset']);

export const financePocketsRowSchema = z.object({
  ...syncable,
  parent_id: nullable(uuid),
  name: z.string().min(1).max(40),
  color: nullable(z.string()),
  rule: financePocketRuleSchema,
  rule_value: rupiah.min(0),
  priority: z.number().int(),
  is_daily: z.boolean(),
  due_day: nullable(z.number().int().min(1).max(31)),
  rollover: financeRolloverSchema,
  rollover_goal_id: nullable(uuid),
  is_archived: z.boolean(),
});

export const financeIncomesRowSchema = z.object({
  ...syncable,
  amount: rupiah.positive(),
  received_on: date,
  period_start: date,
  kind: z.enum(['salary', 'other']),
  note,
  allocation: z.record(z.string(), rupiah),
});

export const financeExpensesRowSchema = z.object({
  ...syncable,
  pocket_id: uuid,
  amount: rupiah.positive(),
  spent_at: timestamp,
  note,
});

export const financeTransfersRowSchema = z.object({
  ...syncable,
  from_pocket_id: nullable(uuid),
  to_pocket_id: nullable(uuid),
  to_goal_id: nullable(uuid),
  amount: rupiah.refine((n) => n !== 0),
  kind: z.enum(['manual', 'rollover']),
  period_start: date,
  note,
});

// ---------- Wake Up ----------
/** Tantangan alarm (02-database §5, `wake_alarms.challenges`). */
export const challengeSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('face'),
    holdSeconds: z.number().int().min(1).max(30),
    requireEyesOpen: z.boolean(),
  }),
  z.object({
    type: z.literal('math'),
    questions: z.number().int().min(1).max(20),
    difficulty: z.enum(['easy', 'medium', 'hard']),
  }),
]);
export type Challenge = z.infer<typeof challengeSchema>;
export { challengeTypeSchema };

/** Jenis tantangan yang sudah dihapus (About #132) dibuang; sisanya tetap divalidasi ketat. */
const storedChallengesSchema = z.preprocess(
  (v) =>
    Array.isArray(v)
      ? v.filter(
          (c: unknown) =>
            typeof c !== 'object' ||
            c === null ||
            isKnownChallengeType((c as { type?: unknown }).type),
        )
      : v,
  z.array(challengeSchema),
);

export const wakeAlarmsRowSchema = z.object({
  ...syncable,
  device_id: nullable(uuid),
  label: z.string(),
  time_mode: z.enum(['fixed', 'linked_event', 'linked_prayer']),
  alarm_time: nullable(time),
  repeat_days: z.array(z.number().int().min(1).max(7)),
  once_date: nullable(date),
  linked_event_id: nullable(uuid),
  linked_anchor: nullable(z.enum(['start', 'end'])),
  linked_prayer: nullable(prayerNameSchema),
  offset_minutes: z.number().int().min(-240).max(240),
  sound: z.string().min(1),
  volume_percent: z.number().int().min(10).max(100),
  ramp_seconds: z.number().int().min(0).max(120),
  vibrate: z.boolean(),
  challenges: storedChallengesSchema,
  challenge_mode: z.enum(['sequence', 'random_one']),
  snooze_max: z.number().int().min(0).max(5),
  snooze_minutes: z.number().int().min(1).max(30),
  max_ring_minutes: z.number().int().min(3).max(60),
  is_enabled: z.boolean(),
});

export const wakeLogsRowSchema = z.object({
  ...owned,
  alarm_id: nullable(uuid),
  device_id: nullable(uuid),
  scheduled_for: timestamp,
  rang_at: nullable(timestamp),
  dismissed_at: nullable(timestamp),
  dismissed_by: nullable(z.enum(['challenge', 'fallback', 'timeout', 'cancelled', 'emergency'])),
  snooze_count: z.number().int().min(0),
  challenge_results: z.array(z.unknown()),
});

// ---------- AI Coach ----------
export const coachReportsRowSchema = z.object({
  ...syncable,
  period_start: date,
  period_end: date,
  metrics: json,
  summary: z.string(),
  // Fase 9. Baris lokal dari sebelum migration belum punya kolom ini.
  wins: z.array(z.unknown()).default([]),
  patterns: z.array(z.unknown()).default([]),
  suggestions: z.array(z.unknown()),
  suggested_base_quota_minutes: nullable(z.number().int().min(0).max(1440)),
  status: z.enum(['new', 'accepted', 'dismissed']),
  model: nullable(z.string()),
});

/** Semua tabel yang disinkronkan, dengan skema barisnya. */
export const rowSchemas = {
  profiles: profilesRowSchema,
  user_settings: userSettingsRowSchema,
  devices: devicesRowSchema,
  spaces: spacesRowSchema,
  space_members: spaceMembersRowSchema,
  events: eventsRowSchema,
  event_exceptions: eventExceptionsRowSchema,
  checkins: checkinsRowSchema,
  activity_types: activityTypesRowSchema,
  goals: goalsRowSchema,
  books: booksRowSchema,
  reading_progress: readingProgressRowSchema,
  book_annotations: bookAnnotationsRowSchema,
  whiteboards: whiteboardsRowSchema,
  whiteboard_files: whiteboardFilesRowSchema,
  whiteboard_frames: whiteboardFramesRowSchema,
  design_components: designComponentsRowSchema,
  boards: boardsRowSchema,
  board_columns: boardColumnsRowSchema,
  cards: cardsRowSchema,
  card_comments: cardCommentsRowSchema,
  card_attachments: cardAttachmentsRowSchema,
  space_projects: spaceProjectsRowSchema,
  space_money: spaceMoneyRowSchema,
  space_activity: spaceActivityRowSchema,
  activity_sessions: activitySessionsRowSchema,
  space_meetings: spaceMeetingsRowSchema,
  space_meeting_replies: spaceMeetingRepliesRowSchema,
  notebooks: notebooksRowSchema,
  notebook_pages: notebookPagesRowSchema,
  guard_apps: guardAppsRowSchema,
  app_usage_daily: appUsageDailyRowSchema,
  quota_ledger: quotaLedgerRowSchema,
  guard_events: guardEventsRowSchema,
  wake_alarms: wakeAlarmsRowSchema,
  wake_logs: wakeLogsRowSchema,
  coach_reports: coachReportsRowSchema,
  finance_goals: financeGoalsRowSchema,
  finance_pockets: financePocketsRowSchema,
  finance_incomes: financeIncomesRowSchema,
  finance_expenses: financeExpensesRowSchema,
  finance_transfers: financeTransfersRowSchema,
} as const;

export type SyncTableName = keyof typeof rowSchemas;
export type RowOf<T extends SyncTableName> = z.infer<(typeof rowSchemas)[T]>;
export const syncTableNames = Object.keys(rowSchemas) as SyncTableName[];

export type ProfileRow = RowOf<'profiles'>;
export type UserSettingsRow = RowOf<'user_settings'>;
export type DeviceRow = RowOf<'devices'>;
export type EventRow = RowOf<'events'>;
export type ActivitySessionRow = RowOf<'activity_sessions'>;
export type SpaceRow = RowOf<'spaces'>;
export type SpaceMemberRow = RowOf<'space_members'>;
export type CardCommentRow = RowOf<'card_comments'>;
export type SpaceActivityRow = RowOf<'space_activity'>;
export type SpaceActivityKind = z.infer<typeof spaceActivityKindSchema>;
export type FinanceGoalRow = RowOf<'finance_goals'>;
export type FinancePocketRow = RowOf<'finance_pockets'>;
export type FinanceIncomeRow = RowOf<'finance_incomes'>;
export type FinanceExpenseRow = RowOf<'finance_expenses'>;
export type FinanceTransferRow = RowOf<'finance_transfers'>;
