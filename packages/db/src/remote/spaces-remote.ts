import {
  createdInviteListSchema,
  invitePreviewListSchema,
  memberProfileListSchema,
  myInviteListSchema,
  spaceErrorCode,
  spaceIdResultSchema,
  spaceInviteListSchema,
  spaceMemberProfileSchema,
  type Cover,
  type CreatedInvite,
  type InvitePreview,
  type MonthNumbers,
  type MyInvite,
  type SpaceErrorCode,
  type SpaceInviteRow,
} from '@lazy-breaker/core';
import type { LbSupabaseClient } from './supabase-client';

/**
 * Aksi ruang tim yang harus online (11-fitur-tim §3.2): undangan, keluar, pindah kepemilikan,
 * dan nama anggota. Perubahan isi ruang (nama ruang, peran, kartu) tetap lewat sync engine.
 * Analogi Laravel: service class yang memanggil endpoint, sementara Model biasa lewat Eloquent.
 */
export type SpacesRemoteErrorCode = SpaceErrorCode | 'offline' | 'forbidden';

export class SpacesRemoteError extends Error {
  constructor(
    readonly code: SpacesRemoteErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'SpacesRemoteError';
  }
}

export interface CreateInviteInput {
  spaceId: string;
  role: 'admin' | 'editor' | 'viewer';
  /** Kosong = undangan tautan. */
  email?: string | null;
  maxUses?: number | null;
  days?: number;
}

export interface MemberProfile {
  userId: string;
  displayName: string;
  avatarPath: string | null;
}

/** Profil lengkap satu anggota ruang. */
export interface MemberProfileDetail extends MemberProfile {
  headline: string | null;
  bio: string | null;
  cover: Cover;
  /** `null` = pemiliknya tidak membagikan angkanya. */
  numbers: MonthNumbers | null;
}

export interface SpacesRemote {
  createInvite(input: CreateInviteInput): Promise<CreatedInvite>;
  /** null = token tidak dikenal. */
  previewInvite(token: string): Promise<InvitePreview | null>;
  myInvites(): Promise<MyInvite[]>;
  /** Mengembalikan id ruang yang dimasuki. */
  acceptInvite(token: string): Promise<string>;
  acceptInviteById(inviteId: string): Promise<string>;
  declineInvite(inviteId: string): Promise<void>;
  /** Undangan yang masih aktif (belum dicabut) di satu ruang; owner/admin saja. */
  listInvites(spaceId: string): Promise<SpaceInviteRow[]>;
  revokeInvite(inviteId: string): Promise<void>;
  leaveSpace(spaceId: string): Promise<void>;
  transferOwnership(spaceId: string, newOwnerId: string): Promise<void>;
  memberProfiles(spaceId: string): Promise<MemberProfile[]>;
  /** `null` = bukan anggota ruang itu (lagi). */
  memberProfile(spaceId: string, userId: string): Promise<MemberProfileDetail | null>;
}

interface Failure {
  message: string;
  code?: string;
}

export function classifySpacesError(error: Failure, status: number): SpacesRemoteError {
  if (status === 0) return new SpacesRemoteError('offline', error.message);
  const known = spaceErrorCode(error.message);
  if (known !== 'unknown') return new SpacesRemoteError(known, error.message);
  if (status === 401 || status === 403 || error.code === '42501') {
    return new SpacesRemoteError('forbidden', error.message);
  }
  return new SpacesRemoteError('unknown', error.message);
}

interface Reply {
  data: unknown;
  error: Failure | null;
  status: number;
}

export class SupabaseSpacesRemote implements SpacesRemote {
  constructor(private readonly client: LbSupabaseClient) {}

  /** Jalankan permintaan; fetch() melempar TypeError saat offline. */
  private async call(request: () => PromiseLike<Reply>): Promise<unknown> {
    let reply: Reply;
    try {
      reply = await request();
    } catch (error) {
      throw new SpacesRemoteError(
        'offline',
        error instanceof Error ? error.message : String(error),
      );
    }
    if (reply.error) throw classifySpacesError(reply.error, reply.status);
    return reply.data;
  }

  async createInvite(input: CreateInviteInput): Promise<CreatedInvite> {
    const data = await this.call(() =>
      this.client.rpc('create_space_invite', {
        p_space: input.spaceId,
        p_role: input.role,
        ...(input.email ? { p_email: input.email } : {}),
        ...(input.maxUses ? { p_max_uses: input.maxUses } : {}),
        ...(input.days ? { p_days: input.days } : {}),
      }),
    );
    const [first] = createdInviteListSchema.parse(data);
    if (!first) throw new SpacesRemoteError('unknown', 'Undangan tidak dibuat');
    return first;
  }

  async previewInvite(token: string): Promise<InvitePreview | null> {
    const data = await this.call(() => this.client.rpc('preview_space_invite', { p_token: token }));
    return invitePreviewListSchema.parse(data)[0] ?? null;
  }

  async myInvites(): Promise<MyInvite[]> {
    const data = await this.call(() => this.client.rpc('my_space_invites'));
    return myInviteListSchema.parse(data);
  }

  async acceptInvite(token: string): Promise<string> {
    const data = await this.call(() => this.client.rpc('accept_space_invite', { p_token: token }));
    return spaceIdResultSchema.parse(data);
  }

  async acceptInviteById(inviteId: string): Promise<string> {
    const data = await this.call(() =>
      this.client.rpc('accept_space_invite_by_id', { p_invite: inviteId }),
    );
    return spaceIdResultSchema.parse(data);
  }

  async declineInvite(inviteId: string): Promise<void> {
    await this.call(() => this.client.rpc('decline_space_invite', { p_invite: inviteId }));
  }

  async listInvites(spaceId: string): Promise<SpaceInviteRow[]> {
    const data = await this.call(() =>
      this.client
        .from('space_invites')
        .select('*')
        .eq('space_id', spaceId)
        .is('revoked_at', null)
        .is('deleted_at', null)
        .order('created_at', { ascending: false }),
    );
    return spaceInviteListSchema.parse(data);
  }

  async revokeInvite(inviteId: string): Promise<void> {
    await this.call(() =>
      this.client
        .from('space_invites')
        .update({ revoked_at: new Date().toISOString() })
        .eq('id', inviteId),
    );
  }

  async leaveSpace(spaceId: string): Promise<void> {
    await this.call(() => this.client.rpc('leave_space', { p_space: spaceId }));
  }

  async transferOwnership(spaceId: string, newOwnerId: string): Promise<void> {
    await this.call(() =>
      this.client.rpc('transfer_space_ownership', { p_space: spaceId, p_new_owner: newOwnerId }),
    );
  }

  async memberProfiles(spaceId: string): Promise<MemberProfile[]> {
    const data = await this.call(() =>
      this.client.rpc('space_member_profiles', { p_space: spaceId }),
    );
    return memberProfileListSchema.parse(data).map((p) => ({
      userId: p.user_id,
      displayName: p.display_name,
      avatarPath: p.avatar_path,
    }));
  }

  async memberProfile(spaceId: string, userId: string): Promise<MemberProfileDetail | null> {
    const data = await this.call(() =>
      this.client.rpc('space_member_profile', { p_space: spaceId, p_user: userId }),
    );
    const [p] = spaceMemberProfileSchema.parse(data);
    if (!p) return null;
    return {
      userId: p.user_id,
      displayName: p.display_name,
      avatarPath: p.avatar_path,
      headline: p.headline,
      bio: p.bio,
      cover: p.cover,
      numbers:
        p.focus_seconds === null || p.tasks_done === null || p.books_written === null
          ? null
          : {
              focusSeconds: p.focus_seconds,
              tasksDone: p.tasks_done,
              booksWritten: p.books_written,
            },
    };
  }
}
