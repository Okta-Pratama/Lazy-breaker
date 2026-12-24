import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { ChoiceGroup } from './ChoiceGroup';

const OPTIONS = [
  { value: 'day', label: 'Hari' },
  { value: 'agenda', label: 'Agenda' },
  { value: 'month', label: 'Bulan' },
];

function Views() {
  const [value, setValue] = useState('day');
  return (
    <ChoiceGroup
      name="view"
      legend="Tampilan"
      options={OPTIONS}
      value={value}
      onChange={setValue}
      variant="tabs"
    />
  );
}

/** Tulisan pilihan yang sedang ditempati kapsul. */
const markedLabel = () => document.querySelector('[data-glide]')?.textContent;

describe('ChoiceGroup tabs', () => {
  it('tetap pilihan radio dengan judul grup, dan kapsulnya ikut yang dipilih', async () => {
    render(<Views />);
    const group = screen.getByRole('group', { name: 'Tampilan' });
    expect(within(group).getAllByRole('radio')).toHaveLength(3);
    expect(within(group).getByRole('radio', { name: 'Hari' })).toBeChecked();
    expect(markedLabel()).toBe('Hari');

    await userEvent.click(within(group).getByText('Bulan'));
    expect(within(group).getByRole('radio', { name: 'Bulan' })).toBeChecked();
    expect(markedLabel()).toBe('Bulan');
  });

  it('bisa dipindah dengan panah keyboard', async () => {
    render(<Views />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Agenda' })).toBeChecked();
    expect(markedLabel()).toBe('Agenda');
  });
});
