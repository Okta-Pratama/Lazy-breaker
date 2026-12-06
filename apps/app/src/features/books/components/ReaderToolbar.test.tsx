import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { ReaderToolbar, type ReaderToolbarProps } from './ReaderToolbar';

const noop = () => undefined;

function renderToolbar(overrides: Partial<ReaderToolbarProps> = {}) {
  const props: ReaderToolbarProps = {
    title: 'Buku',
    nav: { kind: 'pages', page: 1, total: 8, zoom: 1, onGoTo: noop, onZoom: noop },
    hidden: false,
    bookmarked: false,
    showHighlights: true,
    fullscreen: false,
    session: 'off',
    onToggleBookmark: noop,
    onToggleHighlights: noop,
    onOpenNotes: noop,
    onOpenOutline: noop,
    onOpenSearch: noop,
    onZen: noop,
    onToggleFullscreen: noop,
    ...overrides,
  };
  return render(
    <MemoryRouter>
      <ReaderToolbar {...props} />
    </MemoryRouter>,
  );
}

describe('ReaderToolbar', () => {
  it('menu HP tertutup dengan Escape dan ketukan di luar menu', async () => {
    const onMenuOpenChange = vi.fn();
    renderToolbar({ onMenuOpenChange });
    const menu = screen.getByRole('button', { name: 'Menu' });

    await userEvent.click(menu);
    expect(menu).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
    expect(menu).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(menu);
    fireEvent.pointerDown(document.body);
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    expect(onMenuOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('toolbar tersembunyi muncul lagi saat fokus keyboard masuk', () => {
    const onReveal = vi.fn();
    renderToolbar({ hidden: true, onReveal });
    screen.getByRole('link', { name: 'Kembali' }).focus();
    expect(onReveal).toHaveBeenCalled();
  });

  it('Mode Zen: toolbar tidak bisa dijangkau (inert)', () => {
    renderToolbar({ hidden: true, locked: true });
    expect(screen.getByRole('banner', { hidden: true })).toHaveAttribute('inert');
  });
});
