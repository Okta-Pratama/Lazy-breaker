import type { PrototypeReading } from '@lazy-breaker/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { PrototypePanel } from './PrototypePanel';

const box = { x: 0, y: 0, width: 10, height: 10 };
const frames = [
  { id: 'a', name: 'Masuk', box },
  { id: 'b', name: '', box },
  { id: 'c', name: 'Beranda', box },
];
const source = { id: 'x', box, frame: 'a', link: null, broken: false };
const setup = (patch: Partial<PrototypeReading>) => {
  const handlers = { onLink: vi.fn(), onStart: vi.fn(), onPlay: vi.fn() };
  render(
    <PrototypePanel reading={{ frames, start: 'a', arrows: [], source, ...patch }} {...handlers} />,
  );
  return handlers;
};
const options = (label: string) =>
  [...screen.getByLabelText<HTMLSelectElement>(label).options].map((o) => o.text);

beforeAll(async () => {
  await i18n.changeLanguage('id');
});

describe('PrototypePanel', () => {
  it('menyambungkan benda ke halaman lain; halaman tempatnya sendiri tidak ditawarkan', async () => {
    const { onLink } = setup({});
    expect(screen.queryByLabelText('Gerakan')).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText('Saat diketuk'), 'Buka halaman');
    expect(onLink).toHaveBeenLastCalledWith({ to: 'b' });
  });

  it('halaman tanpa nama disebut dengan nomornya, dan geraknya bisa diganti', async () => {
    const { onLink } = setup({ source: { ...source, link: { to: 'c', move: 'instant' } } });
    expect(options('Halaman tujuan')).toEqual(['Halaman 2', 'Beranda']);
    await userEvent.selectOptions(screen.getByLabelText('Gerakan'), 'Memudar');
    expect(onLink).toHaveBeenLastCalledWith({ move: 'dissolve' });
    await userEvent.selectOptions(screen.getByLabelText('Saat diketuk'), 'Tidak ada');
    expect(onLink).toHaveBeenLastCalledWith(null);
  });

  it('memberi tahu bila halaman tujuannya sudah dihapus', () => {
    setup({ source: { ...source, link: { to: 'z', move: 'instant' }, broken: true } });
    expect(screen.getByRole('option', { name: 'Halamannya sudah tidak ada' })).toBeInTheDocument();
  });

  it('tanpa pilihan masih bisa mengatur halaman pertama dan mencoba', async () => {
    const { onStart, onPlay } = setup({ source: null });
    expect(screen.getByText(/Pilih benda di dalam bingkai/)).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Halaman pertama'), 'Beranda');
    expect(onStart).toHaveBeenCalledWith('c');
    await userEvent.click(screen.getByRole('button', { name: 'Coba prototipe' }));
    expect(onPlay).toHaveBeenCalled();
  });

  it('papan tanpa bingkai menjelaskan langkah pertamanya', () => {
    setup({ frames: [], start: null, source: null });
    expect(screen.getByText(/Prototipe butuh halaman/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Coba prototipe' })).toBeNull();
  });
});
