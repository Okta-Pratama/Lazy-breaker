import type { AvatarStorage } from './remote/avatar-storage';
import type { NotebookFileStorage } from './remote/notebook-files';
import type {
  AssistantLimits,
  AssistantRequest,
  AssistantStatus,
  AssistantSummary,
  CreatedInvite,
  InvitePreview,
  ManagedUserDetail,
  ManagedUserList,
  MyInvite,
  PresencePayload,
  SpaceInviteRow,
  SyncTableName,
  UserQuota,
} from '@lazy-breaker/core';
import { inSpaceTables } from './local/database';
import { AdminError, type AdminRemote, type UserQuery } from './remote/admin-remote';
import type { AssistantAnswer, AssistantRemote } from './remote/assistant-remote';
import type { CoachRemote, CoachRequestResult } from './remote/coach-remote';
import type { TableMeta } from './local/table-meta';
import {
  SpacesRemoteError,
  type CreateInviteInput,
  type MemberProfile,
  type MemberProfileDetail,
  type SpacesRemote,
} from './remote/spaces-remote';
import type {
  ChangedRow,
  OwnChangeHandlers,
  SpaceLive,
  SpaceLiveHandlers,
  SpaceRealtime,
} from './remote/space-realtime';
import {
  WhiteboardRemoteError,
  type SaveWhiteboardInput,
  type WhiteboardRemote,
  type WhiteboardServerMeta,
} from './remote/whiteboard-remote';
import {
  GatewayNetworkError,
  spaceColumn,
  type PullCursor,
  type PullFilter,
  type PushResult,
  type RemoteGateway,
  type Row,
} from './sync/gateway';

/**
 * Server palsu di memori untuk tes. Meniru perilaku Supabase yang penting bagi sync:
 * trigger `updated_at`, RLS `user_id = auth.uid()`, index unik "satu sesi berjalan",
 * jaringan putus, dan error sementara.
 */
export class FakeGateway implements RemoteGateway {
  pushCalls = 0;
  /** Cara terakhir tiap baris dikirim (upsert/update), untuk memeriksa pilihan engine. */
  readonly pushModes = new Map<string, TableMeta['pushMode']>();
  private readonly tables = new Map<SyncTableName, Map<string, Row>>();
  private readonly userId: string;
  private clockMs = Date.UTC(2030, 0, 1);
  private frozen = false;
  private online = true;
  private transientOnce = false;
  private failNext: { code: string; permanent: boolean; times: number } | null = null;

  constructor(options: { userId: string }) {
    this.userId = options.userId;
  }

  setOnline(online: boolean): void {
    this.online = online;
  }

  /** Semua penulisan berikutnya mendapat updated_at yang sama persis. */
  freezeClock(): void {
    this.frozen = true;
  }

  failTransientOnce(): void {
    this.transientOnce = true;
  }

  /** `times` push berikutnya gagal dengan kode ini untuk semua baris (mis. 23503 FK). */
  failWith(code: string, options: { permanent: boolean; times?: number }): void {
    this.failNext = { code, permanent: options.permanent, times: options.times ?? 1 };
  }

  /** Tulis langsung di server, seolah dari perangkat lain. */
  serverWrite(table: SyncTableName, row: Row, pk: 'id' | 'user_id' = 'id'): void {
    this.store(table).set(String(row[pk]), { ...row, updated_at: this.tick() });
  }

  /**
   * Transaksi yang commit terlambat: baris baru terlihat dengan `updated_at` yang LEBIH LAMA
   * dari baris yang sudah ditarik perangkat lain (urutan commit ≠ urutan now()).
   */
  serverWriteLate(table: SyncTableName, row: Row, ageMs: number): void {
    const stamp = new Date(this.clockMs - ageMs).toISOString();
    this.store(table).set(String(row.id), { ...row, updated_at: stamp });
  }

  get(table: SyncTableName, id: string): Row | undefined {
    return this.tables.get(table)?.get(id);
  }

  rows(table: SyncTableName): Row[] {
    return [...this.store(table).values()];
  }

  push(table: SyncTableName, rows: Row[], meta: TableMeta): Promise<PushResult[]> {
    if (!this.online) return Promise.reject(new GatewayNetworkError());
    this.pushCalls += 1;
    if (this.transientOnce) {
      this.transientOnce = false;
      return Promise.resolve(
        rows.map((r) => ({
          id: String(r[meta.pk]),
          ok: false as const,
          permanent: false,
          code: '503',
          message: 'Service Unavailable',
        })),
      );
    }
    if (this.failNext) {
      const { code, permanent } = this.failNext;
      this.failNext.times -= 1;
      if (this.failNext.times <= 0) this.failNext = null;
      return Promise.resolve(
        rows.map((r) => ({
          id: String(r[meta.pk]),
          ok: false as const,
          permanent,
          code,
          message: code,
        })),
      );
    }
    const store = this.store(table);
    const results = rows.map((row): PushResult => {
      const id = String(row[meta.pk]);
      this.pushModes.set(id, meta.pushMode);
      const owner = table === 'profiles' ? row.id : row.user_id;
      // Ruang tim: anggota boleh MENGUBAH baris buatan anggota lain (RLS update = keanggotaan),
      // tetapi upsert tetap diperiksa policy insert (pembuat = diri sendiri), seperti Postgres.
      const sharedUpdate = meta.pushMode === 'update' && inSpaceTables.has(table) && store.has(id);
      if (owner !== this.userId && !sharedUpdate) {
        return { id, ok: false, permanent: true, code: '42501', message: 'row-level security' };
      }
      if (meta.pushMode === 'update' && !store.has(id)) {
        return { id, ok: false, permanent: true, code: 'PGRST116', message: 'not found' };
      }
      if (table === 'activity_sessions' && row.ended_at === null && row.deleted_at === null) {
        const clash = [...store.values()].some(
          (s) =>
            s.id !== id &&
            s.user_id === row.user_id &&
            s.ended_at === null &&
            s.deleted_at === null,
        );
        if (clash) {
          return {
            id,
            ok: false,
            permanent: true,
            code: '23505',
            message: 'activity_sessions_one_running',
          };
        }
      }
      store.set(id, { ...row, updated_at: this.tick() });
      return { id, ok: true };
    });
    return Promise.resolve(results);
  }

  pullSince(
    table: SyncTableName,
    cursor: PullCursor | null,
    limit: number,
    meta: TableMeta,
    filter?: PullFilter,
  ): Promise<Row[]> {
    if (!this.online) return Promise.reject(new GatewayNetworkError());
    const column = spaceColumn(table);
    const inScope = (r: Row) => !filter || r[column] === filter.spaceId;
    const key = (r: Row) => [String(r.updated_at), String(r[meta.pk])] as const;
    const after = (r: Row) => {
      if (!cursor) return true;
      const [u, id] = key(r);
      return u > cursor.updatedAt || (u === cursor.updatedAt && id > cursor.id);
    };
    const sorted = this.rows(table)
      .filter((r) => inScope(r) && after(r))
      .sort((a, b) => {
        const [ua, ia] = key(a);
        const [ub, ib] = key(b);
        return ua === ub ? ia.localeCompare(ib) : ua.localeCompare(ub);
      });
    return Promise.resolve(sorted.slice(0, limit));
  }

  private store(table: SyncTableName): Map<string, Row> {
    let store = this.tables.get(table);
    if (!store) {
      store = new Map();
      this.tables.set(table, store);
    }
    return store;
  }

  private tick(): string {
    if (!this.frozen) this.clockMs += 1;
    return new Date(this.clockMs).toISOString();
  }
}

/** Server palsu: baris metadata + file .blb, perilakunya meniru RPC save_whiteboard_file. */
export class FakeWhiteboardRemote implements WhiteboardRemote {
  rows = new Map<
    string,
    { version: number; scenePath: string | null; thumbnailPath?: string | null }
  >();
  files = new Map<string, string>();
  online = true;
  /** Dijalankan tepat sebelum RPC (mensimulasikan perubahan di antara unggah & simpan). */
  beforeSave: (() => Promise<void>) | undefined;
  private readonly userId: string;

  constructor(options: { userId: string }) {
    this.userId = options.userId;
  }

  private check() {
    if (!this.online) throw new WhiteboardRemoteError('offline', 'Failed to fetch');
  }
  uploadScene(path: string, body: string) {
    this.check();
    this.files.set(path, body);
    return Promise.resolve();
  }
  downloadScene(path: string) {
    this.check();
    const body = this.files.get(path);
    if (body === undefined) throw new WhiteboardRemoteError('not-found', path);
    return Promise.resolve(body);
  }
  removeScenes(paths: string[]) {
    this.check();
    for (const p of paths) {
      this.files.delete(p);
      this.blobs.delete(p);
    }
    return Promise.resolve();
  }
  /** Gambar & thumbnail (Blob). */
  blobs = new Map<string, Blob>();
  uploadFile(path: string, body: Blob) {
    this.check();
    this.blobs.set(path, body);
    return Promise.resolve();
  }
  downloadFile(path: string) {
    this.check();
    const blob = this.blobs.get(path);
    if (!blob) throw new WhiteboardRemoteError('not-found', path);
    return Promise.resolve(blob);
  }
  signedUrl(path: string) {
    this.check();
    return Promise.resolve(`https://storage.test/${path}?token=t`);
  }
  async save(input: SaveWhiteboardInput) {
    await this.beforeSave?.();
    this.check();
    const row = this.rows.get(input.id);
    if (!row) throw new WhiteboardRemoteError('not-found', 'WHITEBOARD_NOT_FOUND');
    if (row.version !== input.baseVersion) {
      throw new WhiteboardRemoteError('conflict', 'WHITEBOARD_VERSION_CONFLICT');
    }
    row.version += 1;
    row.scenePath = input.scenePath;
    if (input.thumbnailPath) row.thumbnailPath = input.thumbnailPath;
    return row.version;
  }
  fetchMeta(id: string): Promise<WhiteboardServerMeta | null> {
    this.check();
    const row = this.rows.get(id);
    return Promise.resolve(
      row
        ? { version: row.version, scenePath: row.scenePath, legacyScene: { elements: [] } }
        : null,
    );
  }
  /** "Perangkat lain" menyimpan isi baru langsung ke server. */
  otherDeviceSaves(id: string, content: unknown) {
    const row = this.rows.get(id);
    if (!row) throw new Error('tidak ada');
    // Seperti penyimpan asli: file lama yang ditunjuk server dibersihkan.
    if (row.scenePath) this.files.delete(row.scenePath);
    row.version += 1;
    row.scenePath = `${this.userId}/${id}/scene-v${String(row.version)}-other.blb`;
    this.files.set(row.scenePath, JSON.stringify(content));
  }
}

/**
 * Server palsu untuk aksi ruang tim yang online (undangan, keluar, nama anggota). Isi peta di
 * bawah sesuai skenario tes; `calls` mencatat urutan panggilan.
 */
export class FakeSpacesRemote implements SpacesRemote {
  online = true;
  readonly calls: Array<{ method: keyof SpacesRemote; args: unknown[] }> = [];
  readonly previews = new Map<string, InvitePreview>();
  mine: MyInvite[] = [];
  readonly invites = new Map<string, SpaceInviteRow[]>();
  readonly profiles = new Map<string, MemberProfile[]>();
  /** Kunci: `spaceId/userId`. */
  readonly profileDetails = new Map<string, MemberProfileDetail>();
  /** Dipanggil saat undangan diterima (mis. menulis baris anggota di FakeGateway). */
  onJoin: ((spaceId: string) => void) | undefined;
  private seq = 0;

  private record(method: keyof SpacesRemote, args: unknown[]): void {
    this.calls.push({ method, args });
    if (!this.online) throw new SpacesRemoteError('offline', 'Failed to fetch');
  }

  createInvite(input: CreateInviteInput): Promise<CreatedInvite> {
    this.record('createInvite', [input]);
    this.seq += 1;
    const token = this.seq.toString(16).padStart(48, '0');
    return Promise.resolve({
      id: `0193b000-0000-7000-8000-${this.seq.toString().padStart(12, '0')}`,
      token,
      expires_at: '2030-01-08T00:00:00.000Z',
    });
  }
  previewInvite(token: string): Promise<InvitePreview | null> {
    this.record('previewInvite', [token]);
    return Promise.resolve(this.previews.get(token) ?? null);
  }
  myInvites(): Promise<MyInvite[]> {
    this.record('myInvites', []);
    return Promise.resolve(this.mine);
  }
  acceptInvite(token: string): Promise<string> {
    this.record('acceptInvite', [token]);
    const preview = this.previews.get(token);
    if (!preview) return Promise.reject(new SpacesRemoteError('SPACE_INVITE_NOT_FOUND', token));
    this.onJoin?.(preview.space_id);
    return Promise.resolve(preview.space_id);
  }
  acceptInviteById(inviteId: string): Promise<string> {
    this.record('acceptInviteById', [inviteId]);
    const invite = this.mine.find((i) => i.invite_id === inviteId);
    if (!invite) return Promise.reject(new SpacesRemoteError('SPACE_INVITE_NOT_FOUND', inviteId));
    this.mine = this.mine.filter((i) => i !== invite);
    this.onJoin?.(invite.space_id);
    return Promise.resolve(invite.space_id);
  }
  declineInvite(inviteId: string): Promise<void> {
    this.record('declineInvite', [inviteId]);
    this.mine = this.mine.filter((i) => i.invite_id !== inviteId);
    return Promise.resolve();
  }
  listInvites(spaceId: string): Promise<SpaceInviteRow[]> {
    this.record('listInvites', [spaceId]);
    return Promise.resolve(this.invites.get(spaceId) ?? []);
  }
  revokeInvite(inviteId: string): Promise<void> {
    this.record('revokeInvite', [inviteId]);
    for (const [space, rows] of this.invites) {
      this.invites.set(
        space,
        rows.filter((r) => r.id !== inviteId),
      );
    }
    return Promise.resolve();
  }
  leaveSpace(spaceId: string): Promise<void> {
    this.record('leaveSpace', [spaceId]);
    return Promise.resolve();
  }
  transferOwnership(spaceId: string, newOwnerId: string): Promise<void> {
    this.record('transferOwnership', [spaceId, newOwnerId]);
    return Promise.resolve();
  }
  memberProfiles(spaceId: string): Promise<MemberProfile[]> {
    this.record('memberProfiles', [spaceId]);
    return Promise.resolve(this.profiles.get(spaceId) ?? []);
  }
  memberProfile(spaceId: string, userId: string): Promise<MemberProfileDetail | null> {
    this.record('memberProfile', [spaceId, userId]);
    return Promise.resolve(this.profileDetails.get(`${spaceId}/${userId}`) ?? null);
  }
}

/**
 * Realtime palsu: tes mengirim status anggota lain (`emitPresence`) dan perubahan tabel
 * (`emitChange`), lalu membaca status yang saya kirim (`myStatus`).
 */
export class FakeSpaceRealtime implements SpaceRealtime {
  private readonly rooms = new Map<string, Set<SpaceLiveHandlers>>();
  private readonly others = new Map<string, PresencePayload[]>();
  readonly myStatus = new Map<string, PresencePayload | null>();

  join(spaceId: string, handlers: SpaceLiveHandlers): SpaceLive {
    const room = this.rooms.get(spaceId) ?? new Set();
    room.add(handlers);
    this.rooms.set(spaceId, room);
    queueMicrotask(() => {
      handlers.onConnection?.(true);
      this.broadcast(spaceId);
    });
    return {
      setStatus: (payload) => {
        this.myStatus.set(spaceId, payload);
        this.broadcast(spaceId);
      },
      close: () => {
        room.delete(handlers);
        this.myStatus.delete(spaceId);
      },
    };
  }

  private readonly own = new Map<string, Set<OwnChangeHandlers>>();

  watchOwn(userId: string, handlers: OwnChangeHandlers): { close(): void } {
    const set = this.own.get(userId) ?? new Set();
    set.add(handlers);
    this.own.set(userId, set);
    queueMicrotask(() => handlers.onConnection?.(true));
    return { close: () => set.delete(handlers) };
  }

  watchingOwn(userId: string): boolean {
    return (this.own.get(userId)?.size ?? 0) > 0;
  }

  /** Baris milik `userId` berubah di server: dari perangkat lain, atau gema kiriman sendiri. */
  emitOwnChange(userId: string, row?: ChangedRow): void {
    for (const h of this.own.get(userId) ?? []) h.onChange(row);
  }

  joined(spaceId: string): boolean {
    return (this.rooms.get(spaceId)?.size ?? 0) > 0;
  }

  emitPresence(spaceId: string, list: PresencePayload[]): void {
    this.others.set(spaceId, list);
    this.broadcast(spaceId);
  }

  emitChange(spaceId: string, row?: ChangedRow): void {
    for (const h of this.rooms.get(spaceId) ?? []) h.onChange(row);
  }

  private broadcast(spaceId: string): void {
    const mine = this.myStatus.get(spaceId);
    const list = [...(this.others.get(spaceId) ?? []), ...(mine ? [mine] : [])];
    for (const h of this.rooms.get(spaceId) ?? []) h.onPresence(list);
  }
}

/** Edge Function Coach palsu: atur `result`, `onRequest` untuk meniru laporan yang tersinkron. */
export class FakeCoachRemote implements CoachRemote {
  result: CoachRequestResult = { kind: 'created', reportId: null };
  calls = 0;
  onRequest: (() => Promise<void>) | null = null;

  async requestWeeklyReport(): Promise<CoachRequestResult> {
    this.calls += 1;
    await this.onRequest?.();
    return this.result;
  }
}

/** Asisten palsu: jawabannya diatur tes. */
export class FakeAssistantRemote implements AssistantRemote {
  answers: AssistantAnswer[] = [];
  requests: AssistantRequest[] = [];
  current: AssistantStatus = {
    enabled: true,
    money: true,
    plans: false,
    budgetReached: false,
    photosPerDay: 5,
    messagesPerDay: 20,
    photosUsed: 0,
    messagesUsed: 0,
  };
  month = { costMicros: 0, photos: 0, messages: 0, users: 0 };
  saved: AssistantLimits | null = null;
  people: AssistantSummary['people'] = [];

  ask(request: AssistantRequest): Promise<AssistantAnswer> {
    this.requests.push(request);
    const answer = this.answers.shift() ?? { kind: 'error' };
    if (answer.kind === 'reply') {
      this.current = request.photo
        ? { ...this.current, photosUsed: this.current.photosUsed + 1 }
        : { ...this.current, messagesUsed: this.current.messagesUsed + 1 };
    }
    return Promise.resolve(answer);
  }
  status(): Promise<AssistantStatus> {
    return Promise.resolve(this.current);
  }
  summary(): Promise<AssistantSummary> {
    const { photosPerDay, messagesPerDay } = this.current;
    return Promise.resolve({
      people: this.people,
      limits: this.saved ?? {
        moneyAccess: 'all',
        plansAccess: 'admin',
        photosPerDay,
        messagesPerDay,
        monthlyBudgetMicros: 5_000_000,
      },
      month: this.month,
    });
  }
  saveLimits(limits: AssistantLimits): Promise<void> {
    this.saved = limits;
    return Promise.resolve();
  }
}

/** Kelola Pengguna palsu; `fresh` = kata sandi admin baru saja dimasukkan. */
export class FakeAdminRemote implements AdminRemote {
  people: ManagedUserDetail[] = [];
  fresh = true;
  queries: UserQuery[] = [];

  users(query: UserQuery): Promise<ManagedUserList> {
    this.queries.push(query);
    const text = query.search.trim().toLowerCase();
    const found = this.people.filter(
      (p) =>
        `${p.name} ${p.email}`.toLowerCase().includes(text) &&
        (query.filter === 'all' || p[query.filter]),
    );
    return Promise.resolve({
      total: this.people.length,
      recent: 0,
      matching: found.length,
      users: found.slice(0, query.limit),
    });
  }
  user(id: string): Promise<ManagedUserDetail | null> {
    return Promise.resolve(this.people.find((p) => p.id === id) ?? null);
  }
  setQuota(id: string, quota: UserQuota | null): Promise<void> {
    this.patch(id, { quota });
    return Promise.resolve();
  }
  setAdmin(id: string, admin: boolean): Promise<void> {
    if (!this.fresh) return Promise.reject(new AdminError('confirm_password'));
    this.patch(id, { admin });
    return Promise.resolve();
  }
  setDisabled(id: string, disabled: boolean): Promise<void> {
    if (!this.fresh) return Promise.reject(new AdminError('confirm_password'));
    this.patch(id, { disabled });
    return Promise.resolve();
  }
  private patch(id: string, change: Partial<ManagedUserDetail>): void {
    this.people = this.people.map((p) => (p.id === id ? { ...p, ...change } : p));
  }
}

/** Penyimpanan foto profil palsu (di memori). */
export class FakeAvatarStorage implements AvatarStorage {
  files = new Map<string, Blob>();
  private count = 0;

  upload(userId: string, photo: Blob): Promise<string> {
    this.count += 1;
    const path = `${userId}/${String(this.count)}.jpg`;
    this.files.set(path, photo);
    return Promise.resolve(path);
  }
  download(path: string): Promise<Blob> {
    const file = this.files.get(path);
    return file ? Promise.resolve(file) : Promise.reject(new Error('tidak ada'));
  }
  remove(path: string): Promise<void> {
    this.files.delete(path);
    return Promise.resolve();
  }
}

/** Gambar buku palsu; `online = false` meniru perangkat tanpa internet. */
export class FakeNotebookFiles implements NotebookFileStorage {
  files = new Map<string, Blob>();
  online = true;

  upload(path: string, file: Blob): Promise<void> {
    if (!this.online) return Promise.reject(new Error('offline'));
    this.files.set(path, file);
    return Promise.resolve();
  }
  download(path: string): Promise<Blob> {
    const file = this.online ? this.files.get(path) : undefined;
    return file ? Promise.resolve(file) : Promise.reject(new Error('tidak ada'));
  }
}
