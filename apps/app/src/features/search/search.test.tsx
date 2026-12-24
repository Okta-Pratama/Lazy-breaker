import { newId } from '@lazy-breaker/core';
import { createRepository } from '@lazy-breaker/db';
import { screen } from '@testing-library/react';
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

describe('halaman Cari', () => {
  it('menemukan papan dan melewatkan yang sudah dihapus', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/search');
    const boards = createRepository(db, 'boards', {
      now: Date.now,
      newId,
      userId: () => TEST_USER,
    });
    const row = { description: null, color: null, position: 0, is_archived: false };
    const skripsi = await boards.create({ ...row, title: 'Skripsi', space_id: TEST_SPACE });
    const old = await boards.create({ ...row, title: 'Skripsi lama', space_id: TEST_SPACE });
    await boards.softDelete(old.id);

    await user.type(await screen.findByRole('searchbox', { name: 'Cari di semua fitur' }), 'skr');
    expect(await screen.findByRole('link', { name: 'Skripsi' })).toHaveAttribute(
      'href',
      `/focus/boards/${skripsi.id}`,
    );
    expect(screen.queryByRole('link', { name: 'Skripsi lama' })).toBeNull();
    await user.type(screen.getByRole('searchbox'), 'zzz');
    expect(await screen.findByText('Tidak ada hasil untuk "skrzzz"')).toBeInTheDocument();
  });
});
