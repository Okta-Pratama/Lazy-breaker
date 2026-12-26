import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { DayColumns, type DayColumn } from './DayColumns';

const column = (day: string, value: number, limit: number | null = null): DayColumn => ({
  day,
  label: day,
  value,
  limit,
  text: `${day}, ${String(value)} mnt`,
});
const radio = (name: string) => screen.getByRole('radio', { name });
const bar = (name: string) =>
  [...(radio(name).closest('label')?.querySelectorAll<HTMLElement>('[data-bar]') ?? [])].map(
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

it('membacakan hari terakhir dulu, lalu yang diketuk, ditunjuk, atau dipilih dengan panah', async () => {
  render(<DayColumns label="Tujuh hari" columns={[column('Sen', 10), column('Sel', 0)]} />);
  expect(screen.getByText('Sel, 0 mnt')).toBeInTheDocument();
  expect(bar('Sel, 0 mnt')).toEqual([]);
  const monday = radio('Sen, 10 mnt').closest('label') as HTMLElement;
  fireEvent.pointerEnter(monday, { pointerType: 'mouse' });
  expect(screen.getByText('Sen, 10 mnt')).toBeInTheDocument();
  fireEvent.pointerLeave(monday, { pointerType: 'mouse' });
  expect(screen.getByText('Sel, 0 mnt')).toBeInTheDocument();
  fireEvent.click(radio('Sen, 10 mnt'));
  expect(screen.getByText('Sen, 10 mnt')).toBeInTheDocument();
  expect(radio('Sen, 10 mnt')).toBeChecked();
  await userEvent.keyboard('{Tab}{ArrowRight}');
  expect(screen.getByText('Sel, 0 mnt')).toBeInTheDocument();
});

it('garis target masuk skala, jadi batang di bawahnya tidak tampak penuh', () => {
  render(
    <DayColumns
      label="Tujuh hari"
      initial={0}
      line={{ value: 200, label: 'Target 200' }}
      columns={[
        {
          ...column('Sen', 100),
          parts: [
            { key: 'a', value: 75, color: 'red' },
            { key: 'b', value: 25, color: 'blue' },
          ],
        },
        column('Sel', 50),
      ]}
    />,
  );
  expect(screen.getByText('Target 200')).toBeInTheDocument();
  expect(screen.getByText('Sen, 100 mnt')).toBeInTheDocument();
  expect(bar('Sen, 100 mnt')).toEqual([['value', '50%']]);
  const parts = radio('Sen, 100 mnt').closest('label')?.querySelectorAll('[data-part]');
  expect(parts).toHaveLength(2);
});
