import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import '@/i18n';
import { useUndoStore } from '@/shared/undo-store';
import { useUpdateStore } from '../update-store';
import { UpdateToast } from './UpdateToast';

beforeEach(() => {
  useUpdateStore.setState({ apply: null });
  useUndoStore.setState({ current: null });
});

it('menawarkan versi baru; tidak memuat ulang tanpa ditekan', async () => {
  const apply = vi.fn();
  render(<UpdateToast />);
  expect(screen.queryByRole('button')).toBeNull();
  act(() => useUpdateStore.getState().offer(apply));
  expect(screen.getByText('Versi baru tersedia.')).toBeInTheDocument();
  expect(apply).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Muat ulang' }));
  expect(apply).toHaveBeenCalledOnce();
  await userEvent.click(screen.getByRole('button', { name: 'Nanti' }));
  expect(screen.queryByText('Versi baru tersedia.')).toBeNull();
});

it('menunggu sampai pesan Urungkan selesai', () => {
  render(<UpdateToast />);
  act(() => {
    useUpdateStore.getState().offer(vi.fn());
    useUndoStore.getState().show({ message: 'dihapus', undo: () => Promise.resolve() });
  });
  expect(screen.queryByText('Versi baru tersedia.')).toBeNull();
  act(() => useUndoStore.setState({ current: null }));
  expect(screen.getByText('Versi baru tersedia.')).toBeInTheDocument();
});
