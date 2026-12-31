/**
 * Kelola Pengguna (About #283) lewat fungsi database yang memeriksa sendiri siapa pemanggilnya.
 * Tidak ikut sync: hanya admin yang memakainya, dan hanya saat online.
 */
import {
  managedUserDetailSchema,
  managedUserListSchema,
  type ManagedUserDetail,
  type ManagedUserList,
  type UserFilter,
  type UserQuota,
} from '@lazy-breaker/core';
import type { LbSupabaseClient } from './supabase-client';

/** Sebab penolakan yang bisa dijelaskan ke admin; sisanya `failed`. */
const REASONS = [
  'confirm_password',
  'last_admin',
  'is_admin',
  'account_disabled',
  'offline',
  'failed',
] as const;
export type AdminErrorReason = (typeof REASONS)[number];

export class AdminError extends Error {
  constructor(readonly reason: AdminErrorReason) {
    super(reason);
    this.name = 'AdminError';
  }
}

export interface UserQuery {
  search: string;
  filter: UserFilter;
  limit: number;
}

export interface AdminRemote {
  users(query: UserQuery): Promise<ManagedUserList>;
  /** `null` = akunnya tidak ada (lagi). */
  user(id: string): Promise<ManagedUserDetail | null>;
  /** `null` = kembali ikut jatah untuk semua orang. */
  setQuota(id: string, quota: UserQuota | null): Promise<void>;
  /** Dua yang ini butuh kata sandi yang dimasukkan paling lama 15 menit lalu. */
  setAdmin(id: string, admin: boolean): Promise<void>;
  setDisabled(id: string, disabled: boolean): Promise<void>;
}

interface Reply {
  data: unknown;
  error: { message: string } | null;
  status: number;
}

export function unwrapAdminReply(reply: Reply): unknown {
  if (!reply.error) return reply.data;
  if (reply.status === 0) throw new AdminError('offline');
  const { message } = reply.error;
  throw new AdminError(REASONS.find((reason) => reason === message) ?? 'failed');
}

export class SupabaseAdminRemote implements AdminRemote {
  constructor(private readonly client: LbSupabaseClient) {}

  async users({ search, filter, limit }: UserQuery): Promise<ManagedUserList> {
    const reply = await this.client.rpc('admin_users', {
      p_search: search,
      p_filter: filter,
      p_limit: limit,
    });
    return managedUserListSchema.parse(unwrapAdminReply(reply));
  }

  async user(id: string): Promise<ManagedUserDetail | null> {
    const reply = await this.client.rpc('admin_user', { p_user: id });
    return managedUserDetailSchema.nullable().parse(unwrapAdminReply(reply));
  }

  async setQuota(id: string, quota: UserQuota | null): Promise<void> {
    unwrapAdminReply(
      await this.client.rpc('admin_set_quota', {
        p_user: id,
        // Tipe yang dibuat Supabase tidak mengenal argumen fungsi yang boleh null.
        p_photos: (quota?.photosPerDay ?? null) as number,
        p_messages: (quota?.messagesPerDay ?? null) as number,
      }),
    );
  }

  async setAdmin(id: string, admin: boolean): Promise<void> {
    unwrapAdminReply(await this.client.rpc('admin_set_admin', { p_user: id, p_admin: admin }));
  }

  async setDisabled(id: string, disabled: boolean): Promise<void> {
    unwrapAdminReply(
      await this.client.rpc('admin_set_disabled', { p_user: id, p_disabled: disabled }),
    );
  }
}
