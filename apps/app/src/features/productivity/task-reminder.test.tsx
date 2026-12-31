import { newId, type SpaceRole } from '@lazy-breaker/core';
import { createRepository } from '@lazy-breaker/db';
import { createPlatform, type NotificationActionEvent } from '@lazy-breaker/platform';
import { configure, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp, TEST_SPACE, TEST_USER } from '@/test/render-app';
import { createBoard, createCard } from './lib/board-actions';

configure({ asyncUtilTimeout: 3000 });

const TEAM = '0193a000-0000-7000-8000-00000000cccc';
const OWNER = '22222222-2222-4222-8222-222222222222';
const TS = '2026-12-01T00:00:00.000Z';

async function open(role?: SpaceRole) {
  const platform = createPlatform('web');
  const listeners = new Set<(event: NotificationActionEvent) => void>();
  platform.notifications.onAction = (cb) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  };
  const app = await renderApp('/finance', { platform });
  const { db } = app;
  if (role) {
    const base = { created_at: TS, updated_at: TS, deleted_at: null };
    await db.rows('spaces').put({
      ...base,
      id: TEAM,
      user_id: OWNER,
      kind: 'team',
      name: 'Velora Air',
      color: null,
      settings: {},
    });
    await db.rows('space_members').put({
      ...base,
      id: '0193a000-0000-7000-8000-0000000002aa',
      user_id: TEST_USER,
      space_id: TEAM,
      role,
      consented_at: TS,
      joined_at: TS,
    });
  }
  // Pendengarnya baru terpasang setelah profilnya terbaca (RequireAuth).
  await waitFor(() => expect(listeners.size).toBeGreaterThan(1));
  const deps = { now: Date.now, newId, userId: () => TEST_USER };
  const repos = {
    boards: createRepository(db, 'boards', deps),
    columns: createRepository(db, 'board_columns', deps),
    cards: createRepository(db, 'cards', deps),
  };
  const spaceId = role ? TEAM : TEST_SPACE;
  const board = await createBoard(repos, { title: 'Papan', spaceId, existing: [] }, [
    'Akan',
    'Sedang',
    'Selesai',
  ]);
  const columns = (await db.rows('board_columns').toArray()).filter((c) => c.board_id === board.id);
  const first = columns.find((c) => !c.is_done_column);
  const done = columns.find((c) => c.is_done_column);
  if (!first || !done) throw new Error('kolom tidak ada');
  const card = await createCard(repos, first, 'Revisi bab 2', [], new Date());
  const href = `/focus/boards/${board.id}?card=${card.id}`;
  const press = () => {
    for (const cb of [...listeners]) {
      cb({ id: 5, action: 'finish', data: { key: `card:${card.id}`, href } });
    }
  };
  return { ...app, card, done, board, press };
}

describe('"Tandai selesai" di notifikasi tugas', () => {
  it('memindahkan tugasnya ke kolom selesai tanpa membuka papannya', async () => {
    const { db, card, done, press, router } = await open();
    press();
    await waitFor(async () =>
      expect(await db.rows('cards').get(card.id)).toMatchObject({
        column_id: done.id,
        completed_at: expect.any(String) as unknown,
      }),
    );
    expect(await screen.findByText('"Revisi bab 2" selesai')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/finance');
  });

  it('yang hanya boleh melihat dibawa ke tugasnya, tidak diubah', async () => {
    const { db, card, board, press, router } = await open('viewer');
    press();
    await waitFor(() => expect(router.state.location.pathname).toBe(`/focus/boards/${board.id}`));
    expect((await db.rows('cards').get(card.id))?.completed_at).toBeNull();
  });
});
