import type { z } from 'zod';
import type { spaceRoleSchema } from '../schemas';

/**
 * Izin per peran di ruang (11-fitur-tim §3.1). Database (RLS + trigger) tetap penjaga utama;
 * fungsi ini dipakai UI untuk menyembunyikan tombol yang pasti ditolak server. Analogi Laravel:
 * `@can('update', $board)` di Blade, sementara Policy sebenarnya ada di server.
 */
export type SpaceRole = z.infer<typeof spaceRoleSchema>;
export type SpaceKind = 'personal' | 'team';

export type SpaceAction =
  | 'view'
  | 'edit_content'
  | 'comment'
  | 'use_timer'
  | 'add_deposit'
  | 'manage_money'
  | 'see_presence'
  | 'see_all_reports'
  | 'invite'
  | 'manage_members'
  | 'manage_settings'
  | 'delete_space'
  | 'transfer_ownership';

const RANK: Record<SpaceRole, number> = { owner: 4, admin: 3, editor: 2, viewer: 1 };

export function spaceRoleRank(role: SpaceRole | null | undefined): number {
  return role ? RANK[role] : 0;
}

/** Peran minimum untuk tiap aksi. */
const MIN_ROLE: Record<SpaceAction, SpaceRole> = {
  view: 'viewer',
  edit_content: 'editor',
  comment: 'viewer',
  use_timer: 'editor',
  add_deposit: 'editor',
  manage_money: 'admin',
  see_presence: 'viewer',
  see_all_reports: 'admin',
  invite: 'admin',
  manage_members: 'admin',
  manage_settings: 'admin',
  delete_space: 'owner',
  transfer_ownership: 'owner',
};

/** Aksi yang tidak berlaku di Ruang Pribadi (hanya satu anggota, tidak bisa dihapus). */
const TEAM_ONLY = new Set<SpaceAction>([
  'invite',
  'manage_members',
  'delete_space',
  'transfer_ownership',
]);

export function can(
  role: SpaceRole | null | undefined,
  action: SpaceAction,
  kind: SpaceKind = 'team',
): boolean {
  if (kind === 'personal' && TEAM_ONLY.has(action)) return false;
  return spaceRoleRank(role) >= RANK[MIN_ROLE[action]];
}

const GRANTABLE: readonly SpaceRole[] = ['admin', 'editor', 'viewer'];

/** Peran yang boleh diberikan (undangan / ubah peran): ≤ peran sendiri, tidak pernah owner. */
export function assignableRoles(myRole: SpaceRole | null | undefined): SpaceRole[] {
  if (!can(myRole, 'manage_members')) return [];
  return GRANTABLE.filter((r) => RANK[r] <= spaceRoleRank(myRole));
}

/** Boleh mengubah peran/mengeluarkan anggota ini? Owner hanya berganti lewat pindah kepemilikan. */
export function canManageMember(myRole: SpaceRole | null | undefined, target: SpaceRole): boolean {
  if (target === 'owner') return false;
  return can(myRole, 'manage_members') && RANK[target] <= spaceRoleRank(myRole);
}

/** Owner harus memindahkan kepemilikan dulu sebelum keluar. */
export function canLeave(role: SpaceRole): boolean {
  return role !== 'owner';
}
