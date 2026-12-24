import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Switch } from './switch';

function Alarm({ onChange }: { onChange: (on: boolean) => void }) {
  const [on, setOn] = useState(false);
  return (
    <Switch
      aria-label="Alarm Subuh"
      checked={on}
      onCheckedChange={(next) => {
        setOn(next);
        onChange(next);
      }}
    />
  );
}

describe('Switch', () => {
  it('terbaca sebagai sakelar dan berganti saat diklik', async () => {
    const onChange = vi.fn();
    render(<Alarm onChange={onChange} />);
    const toggle = screen.getByRole('switch', { name: 'Alarm Subuh' });
    expect(toggle).not.toBeChecked();
    await userEvent.click(toggle);
    expect(toggle).toBeChecked();
    await userEvent.click(toggle);
    expect(toggle).not.toBeChecked();
    expect(onChange.mock.calls).toEqual([[true], [false]]);
  });

  it('bisa dipakai dengan keyboard', async () => {
    const onChange = vi.fn();
    render(<Alarm onChange={onChange} />);
    await userEvent.tab();
    expect(screen.getByRole('switch')).toHaveFocus();
    await userEvent.keyboard(' ');
    expect(onChange).toHaveBeenCalledExactlyOnceWith(true);
  });

  it('tidak berganti selama dimatikan', async () => {
    const onChange = vi.fn();
    render(<Switch aria-label="Alarm" checked={false} disabled onCheckedChange={onChange} />);
    await userEvent.click(screen.getByRole('switch'));
    expect(onChange).not.toHaveBeenCalled();
  });
});
