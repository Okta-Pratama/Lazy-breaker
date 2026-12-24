import { newId } from '@lazy-breaker/core';
import { createRepository } from '@lazy-breaker/db';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp, TEST_SPACE, TEST_USER } from '@/test/render-app';
import { matchScore } from './lib/search';

describe('matchScore', () => {
  it('judul berawalan kata kunci paling atas; semua kata harus ada; aksen diabaikan', () => {
    expect(matchScore('lap', 'Laporan akhir', null)).toBe(3);
    expect(matchScore('akhir', 'Laporan akhir', null)).toBe(2);
    expect(matchScore('kampus', 'Laporan akhir', 'untuk kampus')).toBe(1);
    expect(matchScore('laporan kantor', 'Laporan akhir', null)).toBe(0);
    expect(matchScore('cafe', 'Café', null)).toBe(3);
    expect(matchScore('  ', 'Apa saja', null)).toBe(0);
  });
});

describe('lembar Cari', () => {
  it('menemukan papan dan melewatkan yang sudah dihapus', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/finance');
    const boards = createRepository(db, 'boards', {
      now: Date.now,
      newId,
      userId: () => TEST_USER,
    });
    const row = { description: null, color: null, position: 0, is_archived: false };
    const skripsi = await boards.create({ ...row, title: 'Skripsi', space_id: TEST_SPACE });
    const old = await boards.create({ ...row, title: 'Skripsi lama', space_id: TEST_SPACE });
    await boards.softDelete(old.id);

    await screen.findByRole('heading', { level: 1 });
    await user.keyboard('{Control>}k{/Control}');
    await user.type(await screen.findByRole('searchbox', { name: 'Cari di semua fitur' }), 'skr');
    expect(await screen.findByRole('link', { name: 'Skripsi' })).toHaveAttribute(
      'href',
      `/focus/boards/${skripsi.id}`,
    );
    expect(screen.queryByRole('link', { name: 'Skripsi lama' })).toBeNull();
    await user.type(screen.getByRole('searchbox'), 'zzz');
    expect(await screen.findByText('Tidak ada hasil untuk "skrzzz"')).toBeInTheDocument();
    // Lembar menutup dan halaman di belakangnya tetap sama.
    await user.click(screen.getByRole('button', { name: 'Batal' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(router.state.location.pathname).toBe('/finance');
  });

  it('Enter membuka hasil teratas', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/');
    const board = await createRepository(db, 'boards', {
      now: Date.now,
      newId,
      userId: () => TEST_USER,
    }).create({
      description: null,
      color: null,
      position: 0,
      is_archived: false,
      title: 'Skripsi',
      space_id: TEST_SPACE,
    });
    const [button] = await screen.findAllByRole('button', { name: 'Cari' });
    if (!button) throw new Error('tombol Cari tidak ada');
    await user.click(button);
    await user.type(await screen.findByRole('searchbox'), 'skr');
    await screen.findByRole('link', { name: 'Skripsi' });
    await user.keyboard('{Enter}');
    await waitFor(() => expect(router.state.location.pathname).toBe(`/focus/boards/${board.id}`));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('alamat lama membuka lembarnya di Hari Ini, lengkap dengan kata kuncinya', async () => {
    const { router } = await renderApp('/search?q=skripsi');
    expect(await screen.findByRole('searchbox')).toHaveValue('skripsi');
    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(router.state.location.pathname).toBe('/');
  });
});
