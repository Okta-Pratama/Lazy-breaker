import {
  can,
  memberStatuses,
  type MemberLiveStatus,
  type SpaceKind,
  type SpaceMemberRow,
  type SpaceRole,
  type SpaceRow,
} from '@lazy-breaker/core';
import { useLiveRows, type MemberProfile } from '@lazy-breaker/db';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { liveOf, useSpaceLiveStore } from './live-store';

export interface MySpace {
  space: SpaceRow;
  role: SpaceRole;
  kind: SpaceKind;
}

/**
 * Ruang yang bisa saya buka: Ruang Pribadi (selalu owner) + ruang tim tempat saya anggota aktif.
 * Urut: Pribadi dulu, lalu nama.
 */
export function useMySpaces(): MySpace[] | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  return useLiveRows(async () => {
    if (!userId) return [];
    const [spaces, members] = await Promise.all([
      db.rows('spaces').toArray(),
      db.rows('space_members').where('user_id').equals(userId).toArray(),
    ]);
    const roleOf = new Map(
      members.filter((m) => m.deleted_at === null).map((m) => [m.space_id, m.role]),
    );
    // Ruang tim yang baru saya buat: baris owner dibuat trigger server dan baru tiba saat sync.
    const everMember = new Set(members.map((m) => m.space_id));
    const out: MySpace[] = [];
    for (const space of spaces) {
      if (space.deleted_at !== null) continue;
      if (space.kind === 'personal') {
        if (space.user_id === userId) out.push({ space, role: 'owner', kind: 'personal' });
        continue;
      }
      const role =
        roleOf.get(space.id) ??
        (space.user_id === userId && !everMember.has(space.id) ? 'owner' : undefined);
      if (role) out.push({ space, role, kind: 'team' });
    }
    return out.sort((a, b) =>
      a.kind === b.kind ? a.space.name.localeCompare(b.space.name) : a.kind === 'personal' ? -1 : 1,
    );
  }, [db, userId]);
}

/** Jumlah anggota aktif per ruang (dari sync). */
export function useMemberCounts(): Map<string, number> | undefined {
  const { db } = useData();
  return useLiveRows(async () => {
    const counts = new Map<string, number>();
    for (const m of await db.rows('space_members').toArray()) {
      if (m.deleted_at === null) counts.set(m.space_id, (counts.get(m.space_id) ?? 0) + 1);
    }
    return counts;
  }, [db]);
}

/** Satu ruang yang bisa saya buka; `null` = tidak ada / bukan anggota lagi. */
export function useMySpace(spaceId: string | undefined): MySpace | null | undefined {
  const spaces = useMySpaces();
  if (!spaces) return undefined;
  return spaces.find((s) => s.space.id === spaceId) ?? null;
}

/** Anggota aktif satu ruang (dari sync), urut peran lalu tanggal bergabung. */
export function useSpaceMembers(spaceId: string | undefined): SpaceMemberRow[] | undefined {
  const { db } = useData();
  return useLiveRows(async () => {
    if (!spaceId) return [];
    const rows = await db.rows('space_members').where('space_id').equals(spaceId).toArray();
    const rank: Record<SpaceRole, number> = { owner: 0, admin: 1, editor: 2, viewer: 3 };
    return rows
      .filter((m) => m.deleted_at === null)
      .sort((a, b) => rank[a.role] - rank[b.role] || a.joined_at.localeCompare(b.joined_at));
  }, [db, spaceId]);
}

const profilesKey = (spaceId: string) => `spaces.profiles.${spaceId}`;

/**
 * Nama anggota (termasuk mantan anggota) lewat RPC, disimpan di kv supaya tetap tampil offline.
 * Analogi Laravel: cache()->remember() dengan data lama dipakai saat API tidak terjangkau.
 */
export function useMemberProfiles(spaceId: string | undefined): MemberProfile[] {
  const { db, spaces } = useData();
  const cached = useLiveRows(async () => {
    if (!spaceId) return [];
    const entry = await db.kv.get(profilesKey(spaceId));
    return Array.isArray(entry?.value) ? (entry.value as MemberProfile[]) : [];
  }, [db, spaceId]);
  const fresh = useQuery({
    queryKey: ['space-profiles', spaceId],
    queryFn: () => spaces.memberProfiles(spaceId ?? ''),
    enabled: Boolean(spaceId),
    staleTime: 5 * 60_000,
    retry: false,
  });
  useEffect(() => {
    if (spaceId && fresh.data) void db.kv.put({ key: profilesKey(spaceId), value: fresh.data });
  }, [db, spaceId, fresh.data]);
  return fresh.data ?? cached ?? [];
}

/**
 * Nama tampilan per user id untuk ruang ini. Diri sendiri = "Kamu"; nama kosong = "Anggota".
 */
export function useMemberNames(spaceId: string | undefined): (userId: string | null) => string {
  const { t } = useTranslation();
  const { session } = useData();
  const profiles = useMemberProfiles(spaceId);
  return useMemo(() => {
    const names = new Map(profiles.map((p) => [p.userId, p.displayName]));
    return (userId: string | null) => {
      if (!userId) return t('spaces.activity.system');
      if (userId === session?.userId) return t('spaces.detail.you');
      return names.get(userId) || t('spaces.detail.unknownMember');
    };
  }, [profiles, session?.userId, t]);
}

export interface TeamContext {
  spaceId: string;
  role: SpaceRole;
  /** Anggota aktif, diri sendiri bernama "Saya" (pilihan penugasan). */
  members: { userId: string; name: string }[];
  readOnly: boolean;
  nameOf: (userId: string | null) => string;
  /** Untuk `ProfilePhoto`: nama lengkapnya (juga milikku) dan alamat fotonya. */
  faceOf: (userId: string) => { path: string | null; name: string };
}

/** Konteks ruang tim untuk board/kartu; `null` di Ruang Pribadi atau saat memuat. */
export function useTeamContext(spaceId: string | undefined): TeamContext | null {
  const { t } = useTranslation();
  const { session } = useData();
  const mine = useMySpace(spaceId);
  const members = useSpaceMembers(mine?.kind === 'team' ? spaceId : undefined);
  const nameOf = useMemberNames(mine?.kind === 'team' ? spaceId : undefined);
  const profiles = useMemberProfiles(mine?.kind === 'team' ? spaceId : undefined);
  return useMemo(() => {
    if (!mine || mine.kind !== 'team') return null;
    return {
      spaceId: mine.space.id,
      role: mine.role,
      members: (members ?? []).map((m) => ({
        userId: m.user_id,
        name: m.user_id === session?.userId ? t('spaces.assignee.me') : nameOf(m.user_id),
      })),
      readOnly: !can(mine.role, 'edit_content', 'team'),
      nameOf,
      faceOf: (userId) => {
        const profile = profiles.find((p) => p.userId === userId);
        return { path: profile?.avatarPath ?? null, name: profile?.displayName || nameOf(userId) };
      },
    };
  }, [mine, members, nameOf, profiles, session?.userId, t]);
}

/** Status langsung semua anggota ruang (Presence, dengan cadangan sesi berjalan hasil sync). */
export function useSpaceLive(spaceId: string | undefined): {
  statuses: MemberLiveStatus[] | undefined;
  connected: boolean;
} {
  const { db, session } = useData();
  const selfId = session?.userId;
  const members = useSpaceMembers(spaceId);
  const live = useSpaceLiveStore((s) => (spaceId ? liveOf(s.bySpace, spaceId) : undefined));
  const running = useLiveRows(async () => {
    if (!spaceId) return [];
    const rows = await db.rows('activity_sessions').where('space_id').equals(spaceId).toArray();
    return rows.filter((s) => s.ended_at === null && s.deleted_at === null);
  }, [db, spaceId]);
  const statuses = useMemo(() => {
    if (!spaceId || !members || !running) return undefined;
    return memberStatuses({
      spaceId,
      members: members.map((m) => m.user_id),
      presence: live?.list ?? [],
      runningSessions: running,
      selfId,
    });
  }, [spaceId, members, running, live, selfId]);
  return { statuses, connected: live?.connected ?? false };
}
