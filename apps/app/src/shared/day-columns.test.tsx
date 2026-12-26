import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { DayColumns, type DayColumn } from './DayColumns';

const column = (day: string, value: number, limit: number | null = null): DayColumn => ({
  day,
  label: day,
  value,
  limit,
  text: `${day}, ${String(value)} mnt`,
});
const bar = (name: string) =>
  [...screen.getByRole('button', { name }).querySelectorAll<HTMLElement>('[data-bar]')].map(
    (part) => [part.dataset.bar, part.style.height],
  );

it('tinggi tiap batang sebanding dengan angkanya', () => {
  render(<DayColumns label="Tujuh hari" columns={[column('Sen', 111), column('Sel', 222)]} />);
  expect(bar('Sen, 111 mnt')).toEqual([['value', '50%']]);
  expect(bar('Sel, 222 mnt')).toEqual([['value', '100%']]);
});

it('bagian yang lewat dari batas digambar terpisah', () => {
  render(
    <DayColumns label="Tujuh hari" columns={[column('Sen', 100, 80), column('Sel', 50, 80)]} />,
  );
  expect(bar('Sen, 100 mnt')).toEqual([
    ['over', '20%'],
    ['value', '80%'],
  ]);
  expect(bar('Sel, 50 mnt')).toEqual([['value', '50%']]);
});

it('membacakan hari terakhir dulu, lalu yang diketuk atau ditunjuk', () => {
  render(<DayColumns label="Tujuh hari" columns={[column('Sen', 10), column('Sel', 0)]} />);
  const readout = screen.getByRole('status');
  expect(readout).toHaveTextContent('Sel, 0 mnt');
  expect(bar('Sel, 0 mnt')).toEqual([]);
  fireEvent.pointerEnter(screen.getByRole('button', { name: 'Sen, 10 mnt' }), {
    pointerType: 'mouse',
  });
  expect(readout).toHaveTextContent('Sen, 10 mnt');
  fireEvent.pointerLeave(screen.getByRole('button', { name: 'Sen, 10 mnt' }), {
    pointerType: 'mouse',
  });
  expect(readout).toHaveTextContent('Sel, 0 mnt');
  fireEvent.click(screen.getByRole('button', { name: 'Sen, 10 mnt' }));
  expect(readout).toHaveTextContent('Sen, 10 mnt');
  expect(screen.getByRole('button', { name: 'Sen, 10 mnt' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});
