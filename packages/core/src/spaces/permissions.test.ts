import { describe, expect, it } from 'vitest';
import {
  assignableRoles,
  can,
  canLeave,
  canManageMember,
  spaceRoleRank,
  type SpaceAction,
} from './permissions';

describe('spaceRoleRank', () => {
  it('owner > admin > editor > viewer > bukan anggota', () => {
    expect(spaceRoleRank('owner')).toBe(4);
    expect(spaceRoleRank('admin')).toBe(3);
    expect(spaceRoleRank('editor')).toBe(2);
    expect(spaceRoleRank('viewer')).toBe(1);
    expect(spaceRoleRank(null)).toBe(0);
  });
});

describe('can (matriks 11 §3.1)', () => {
  const matrix: Array<[SpaceAction, boolean, boolean, boolean, boolean]> = [
    // aksi, owner, admin, editor, viewer
    ['view', true, true, true, true],
    ['edit_content', true, true, true, false],
    ['comment', true, true, true, true],
    ['use_timer', true, true, true, false],
    ['add_deposit', true, true, true, false],
    ['manage_money', true, true, false, false],
    ['see_presence', true, true, true, true],
    ['see_all_reports', true, true, false, false],
    ['invite', true, true, false, false],
    ['manage_members', true, true, false, false],
    ['manage_settings', true, true, false, false],
    ['delete_space', true, false, false, false],
    ['transfer_ownership', true, false, false, false],
  ];

  it.each(matrix)('%s', (action, owner, admin, editor, viewer) => {
    expect(can('owner', action)).toBe(owner);
    expect(can('admin', action)).toBe(admin);
    expect(can('editor', action)).toBe(editor);
    expect(can('viewer', action)).toBe(viewer);
    expect(can(null, action)).toBe(false);
  });

  it('Ruang Pribadi tidak bisa mengundang, menghapus, atau memindah kepemilikan', () => {
    expect(can('owner', 'invite', 'personal')).toBe(false);
    expect(can('owner', 'manage_members', 'personal')).toBe(false);
    expect(can('owner', 'delete_space', 'personal')).toBe(false);
    expect(can('owner', 'transfer_ownership', 'personal')).toBe(false);
    expect(can('owner', 'edit_content', 'personal')).toBe(true);
    expect(can('owner', 'manage_settings', 'personal')).toBe(true);
  });
});

describe('assignableRoles', () => {
  it('owner & admin memberi peran sampai admin, tidak pernah owner', () => {
    expect(assignableRoles('owner')).toEqual(['admin', 'editor', 'viewer']);
    expect(assignableRoles('admin')).toEqual(['admin', 'editor', 'viewer']);
  });

  it('editor, viewer, dan bukan anggota tidak bisa memberi peran', () => {
    expect(assignableRoles('editor')).toEqual([]);
    expect(assignableRoles('viewer')).toEqual([]);
    expect(assignableRoles(null)).toEqual([]);
  });
});

describe('canManageMember', () => {
  it('admin mengatur anggota setingkat atau di bawahnya, kecuali owner', () => {
    expect(canManageMember('admin', 'editor')).toBe(true);
    expect(canManageMember('admin', 'admin')).toBe(true);
    expect(canManageMember('admin', 'owner')).toBe(false);
    expect(canManageMember('owner', 'admin')).toBe(true);
  });

  it('owner tidak bisa diatur siapa pun (pakai pindah kepemilikan)', () => {
    expect(canManageMember('owner', 'owner')).toBe(false);
  });

  it('editor & viewer tidak mengatur anggota', () => {
    expect(canManageMember('editor', 'viewer')).toBe(false);
    expect(canManageMember('viewer', 'viewer')).toBe(false);
  });
});

describe('canLeave', () => {
  it('semua kecuali owner boleh keluar', () => {
    expect(canLeave('owner')).toBe(false);
    expect(canLeave('admin')).toBe(true);
    expect(canLeave('viewer')).toBe(true);
  });
});
