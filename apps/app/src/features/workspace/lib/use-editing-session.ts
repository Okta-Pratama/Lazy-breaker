import { editingSummary, emptyEditingClock, recordEdit } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { useCallback, useEffect, useRef } from 'react';
import { useData } from '@/app/data/data-context';
import { currentDeviceId } from '@/app/data/device';
import { useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import type { WhiteboardRow } from './hooks';

const iso = (ms: number) => new Date(ms).toISOString();

/** Slug jenis aktivitas dari `productivity.workspaceCountsAs`; null = tidak dicatat. */
function useWorkspaceCountsAs(): string | null {
  const { db, session } = useData();
  const userId = session?.userId;
  const value = useLiveRows(async () => {
    if (!userId) return null;
    const row = await db.rows('user_settings').get(userId);
    const raw = (row?.productivity as { workspaceCountsAs?: unknown } | undefined)
      ?.workspaceCountsAs;
    return typeof raw === 'string' && raw !== '' ? raw : null;
  }, [db, userId]);
  return value ?? null;
}

/**
 * Waktu aktif menyunting (ada perubahan dalam 2 menit terakhir) dicatat sebagai sesi
 * `workspace` (06 §8), hanya bila pengguna memilih jenisnya di Pengaturan › Produktif.
 *
 * Seperti Sesi Membaca, baris ditulis saat selesai (keluar editor / aplikasi ke latar),
 * jadi tidak pernah ada sesi "berjalan" yang tertinggal. Bila timer sedang berjalan, waktu
 * itu sudah dihitung timer, jadi sesi menyunting tidak dicatat agar tidak ganda.
 */
export function useEditingSession(row: WhiteboardRow): { edit: () => void } {
  const { db, session } = useData();
  const platform = usePlatform();
  const sessions = useRepository('activity_sessions');
  const slug = useWorkspaceCountsAs();
  const userId = session?.userId;
  const clock = useRef(emptyEditingClock());
  const slugRef = useRef(slug);
  useEffect(() => {
    slugRef.current = slug;
  }, [slug]);

  const edit = useCallback(() => {
    if (slugRef.current) clock.current = recordEdit(clock.current, Date.now());
  }, []);

  const finish = useCallback(async () => {
    const summary = editingSummary(clock.current);
    clock.current = emptyEditingClock();
    const typeSlug = slugRef.current;
    if (!summary?.worthRecording || !typeSlug || !sessions || !userId) return;
    const all = await db.rows('activity_sessions').toArray();
    if (all.some((s) => s.ended_at === null && s.deleted_at === null)) return;
    const type = (await db.rows('activity_types').toArray()).find(
      (t) => t.slug === typeSlug && t.deleted_at === null,
    );
    if (!type) return;
    const elapsed = Math.round((summary.endedAt - summary.startedAt) / 1000);
    await sessions.create({
      space_id: row.space_id,
      device_id: await currentDeviceId(platform, userId, Date.now()),
      activity_type_id: type.id,
      card_id: null,
      book_id: null,
      whiteboard_id: row.id,
      source: 'workspace',
      started_at: iso(summary.startedAt),
      ended_at: iso(summary.endedAt),
      paused_seconds: Math.max(0, elapsed - summary.activeSeconds),
      active_seconds: summary.activeSeconds,
      note: null,
      focus_rating: null,
      idle_seconds: 0,
      idle_kept_seconds: 0,
    });
  }, [db, platform, row.id, row.space_id, sessions, userId]);

  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === 'hidden') void finish();
    };
    const onPageHide = () => void finish();
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('pagehide', onPageHide);
      void finish();
    };
  }, [finish]);

  return { edit };
}
